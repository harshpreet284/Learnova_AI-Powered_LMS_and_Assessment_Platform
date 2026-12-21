import mongoose from "mongoose";
import { Quiz } from "../models/Quiz.js";
import { QuizAttempt } from "../models/QuizAttempt.js";
import { AppError } from "../utils/appError.js";

/**
 * Historical student results and progress are strictly scoped to `req.user.id`.
 * They intentionally remain accessible even if a course is later unpublished
 * or the student's enrollment status changes from active.
 */

const DEFAULT_RESULTS_LIMIT = 100;
const MAX_RESULTS_LIMIT = 200;
const RECENT_ATTEMPTS_LIMIT = 20;

export function calculatePercentage(score, totalQuestions) {
  if (
    typeof score !== "number" ||
    typeof totalQuestions !== "number" ||
    totalQuestions <= 0
  ) {
    return 0;
  }
  return Math.round((score / totalQuestions) * 10000) / 100;
}

export function calculateDurationSeconds(startedAt, submittedAt) {
  if (!startedAt || !submittedAt) return null;
  const startMs = new Date(startedAt).getTime();
  const endMs = new Date(submittedAt).getTime();
  if (Number.isNaN(startMs) || Number.isNaN(endMs)) return null;
  return Math.max(0, Math.round((endMs - startMs) / 1000));
}

export async function getStudentQuizResult(req, res) {
  const { quizId } = req.params;

  if (!mongoose.isValidObjectId(quizId)) {
    throw new AppError("Invalid quiz ID", 400);
  }

  const quiz = await Quiz.findById(quizId).select("_id title");
  if (!quiz) {
    throw new AppError("Quiz not found", 404);
  }

  const attempt = await QuizAttempt.findOne({
    student: req.user.id,
    quiz: quiz._id,
  });

  if (!attempt) {
    throw new AppError("Quiz attempt not found", 404);
  }

  if (attempt.status === "in_progress") {
    throw new AppError(
      "Quiz attempt is still in progress. Submit it before viewing results.",
      409
    );
  }

  if (attempt.status === "expired") {
    return res.status(200).json({
      success: true,
      message: "Quiz attempt expired before submission.",
      data: {
        result: {
          attemptId: String(attempt._id),
          quizId: String(quiz._id),
          quizTitle: quiz.title,
          status: "expired",
          score: null,
          totalQuestions: attempt.totalQuestions,
          percentage: null,
          startedAt: attempt.startedAt,
          submittedAt: null,
          durationSeconds: null,
        },
      },
    });
  }

  const score = attempt.score ?? 0;
  const totalQuestions = attempt.totalQuestions;

  return res.status(200).json({
    success: true,
    message: "Quiz result retrieved successfully.",
    data: {
      result: {
        attemptId: String(attempt._id),
        quizId: String(quiz._id),
        quizTitle: quiz.title,
        status: "submitted",
        score,
        totalQuestions,
        percentage: calculatePercentage(score, totalQuestions),
        startedAt: attempt.startedAt,
        submittedAt: attempt.submittedAt,
        durationSeconds: calculateDurationSeconds(
          attempt.startedAt,
          attempt.submittedAt
        ),
      },
    },
  });
}

export async function getStudentProgress(req, res) {
  const attempts = await QuizAttempt.find({
    student: req.user.id,
    status: "submitted",
  })
    .populate("quiz", "title")
    .sort({ submittedAt: -1, createdAt: -1 });

  let totalQuestionsAttempted = 0;
  let totalCorrectAnswers = 0;

  for (const attempt of attempts) {
    totalQuestionsAttempted += attempt.totalQuestions || 0;
    totalCorrectAnswers += attempt.score || 0;
  }

  const totalSubmittedQuizzes = attempts.length;
  const overallPercentage =
    totalQuestionsAttempted > 0
      ? calculatePercentage(totalCorrectAnswers, totalQuestionsAttempted)
      : 0;

  const recentAttempts = attempts
    .slice(0, RECENT_ATTEMPTS_LIMIT)
    .map((attempt) => ({
      attemptId: String(attempt._id),
      quizId: String(attempt.quiz?._id || attempt.quiz),
      quizTitle: attempt.quiz?.title || "Untitled quiz",
      courseId: String(attempt.course),
      score: attempt.score ?? 0,
      totalQuestions: attempt.totalQuestions,
      percentage: calculatePercentage(
        attempt.score ?? 0,
        attempt.totalQuestions
      ),
      submittedAt: attempt.submittedAt,
      durationSeconds: calculateDurationSeconds(
        attempt.startedAt,
        attempt.submittedAt
      ),
    }));

  return res.status(200).json({
    success: true,
    message: "Student progress retrieved successfully.",
    data: {
      progress: {
        totalSubmittedQuizzes,
        totalQuestionsAttempted,
        totalCorrectAnswers,
        overallPercentage,
        recentAttempts,
      },
    },
  });
}

export async function getStudentAttempts(req, res) {
  const attempts = await QuizAttempt.find({
    student: req.user.id,
  })
    .populate("quiz", "title")
    .populate("course", "title")
    .sort({ submittedAt: -1, startedAt: -1, createdAt: -1 });

  const nowMs = Date.now();
  const formatted = attempts.map((attempt) => {
    const isPastExpiry =
      attempt.status === "in_progress" &&
      attempt.expiresAt &&
      nowMs > new Date(attempt.expiresAt).getTime();

    const effectiveStatus = isPastExpiry ? "expired" : attempt.status;
    const isSubmitted = effectiveStatus === "submitted";
    const score = isSubmitted ? (attempt.score ?? 0) : null;
    const totalQuestions = attempt.totalQuestions;

    return {
      attemptId: String(attempt._id),
      quizId: String(attempt.quiz?._id || attempt.quiz),
      quizTitle: attempt.quiz?.title || "Untitled quiz",
      courseId: String(attempt.course?._id || attempt.course),
      courseTitle: attempt.course?.title || "Course unavailable",
      status: effectiveStatus,
      startedAt: attempt.startedAt,
      expiresAt: attempt.expiresAt,
      submittedAt: isSubmitted ? attempt.submittedAt : null,
      score,
      totalQuestions,
      percentage: isSubmitted
        ? calculatePercentage(score, totalQuestions)
        : null,
      durationSeconds: isSubmitted
        ? calculateDurationSeconds(attempt.startedAt, attempt.submittedAt)
        : null,
    };
  });

  return res.status(200).json({
    success: true,
    message: "Student attempts retrieved successfully.",
    data: {
      attempts: formatted,
    },
  });
}

export async function getInstructorCourseResults(req, res) {
  const filter = {
    course: req.course._id,
    status: "submitted",
  };

  if (req.query.quizId !== undefined) {
    const quizId = String(req.query.quizId).trim();
    if (!mongoose.isValidObjectId(quizId)) {
      throw new AppError("Invalid quizId filter", 400);
    }
    filter.quiz = quizId;
  }

  const requestedLimit = Number.parseInt(req.query.limit, 10);
  const limit = Number.isFinite(requestedLimit)
    ? Math.min(Math.max(requestedLimit, 1), MAX_RESULTS_LIMIT)
    : DEFAULT_RESULTS_LIMIT;

  const attempts = await QuizAttempt.find(filter)
    .populate("student", "name")
    .populate("quiz", "title")
    .sort({ submittedAt: -1, createdAt: -1 })
    .limit(limit);

  const results = attempts.map((attempt) => ({
    attemptId: String(attempt._id),
    student: {
      id: String(attempt.student?._id || attempt.student),
      name: attempt.student?.name || "Student",
    },
    quiz: {
      id: String(attempt.quiz?._id || attempt.quiz),
      title: attempt.quiz?.title || "Untitled quiz",
    },
    score: attempt.score ?? 0,
    totalQuestions: attempt.totalQuestions,
    percentage: calculatePercentage(attempt.score ?? 0, attempt.totalQuestions),
    submittedAt: attempt.submittedAt,
  }));

  return res.status(200).json({
    success: true,
    message: "Course results retrieved successfully.",
    data: {
      courseId: String(req.course._id),
      results,
      limit,
    },
  });
}
