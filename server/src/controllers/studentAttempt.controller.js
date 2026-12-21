import mongoose from "mongoose";
import { Course } from "../models/Course.js";
import { Quiz } from "../models/Quiz.js";
import { QuizAttempt } from "../models/QuizAttempt.js";
import { AppError } from "../utils/appError.js";
import { startAttemptSchema } from "../utils/quizAttempt.validation.js";

/**
 * NOTE: Student-course Enrollment is not yet implemented in this codebase
 * (planned for Phase 8). Once Enrollment exists, assertPublishedQuizAccess()
 * must enforce an active enrollment check before creating or returning attempts.
 */

async function assertPublishedQuizAccess(quizId) {
  if (!mongoose.isValidObjectId(quizId)) {
    throw new AppError("Invalid quiz ID", 400);
  }

  const quiz = await Quiz.findOne({
    _id: quizId,
    status: "published",
  }).select("+snapshotQuestions");

  if (!quiz) {
    throw new AppError("Quiz not found", 404);
  }

  const course = await Course.findOne({
    _id: quiz.course,
    published: true,
  }).select("_id");

  if (!course) {
    throw new AppError("Quiz not found", 404);
  }

  return quiz;
}

function respondWithExistingAttempt(res, attempt) {
  return res.status(200).json({
    success: true,
    message:
      attempt.status === "in_progress"
        ? "Existing quiz attempt retrieved."
        : `Quiz attempt already ${attempt.status}.`,
    data: {
      attempt: attempt.toSafeJSON(),
    },
  });
}

export async function startOrResumeAttempt(req, res) {
  if (
    req.body &&
    typeof req.body === "object" &&
    Object.keys(req.body).length > 0
  ) {
    const parsed = startAttemptSchema.safeParse(req.body);
    if (!parsed.success) {
      const errors = parsed.error.issues.map((issue) => ({
        field: issue.path.join(".") || "body",
        message: issue.message,
      }));
      throw new AppError("Validation failed", 422, errors);
    }
  }

  const quiz = await assertPublishedQuizAccess(req.params.quizId);

  if (
    !Array.isArray(quiz.snapshotQuestions) ||
    quiz.snapshotQuestions.length < 1 ||
    !quiz.snapshotVersion ||
    quiz.snapshotVersion < 1
  ) {
    throw new AppError(
      "This quiz does not have a valid publication snapshot.",
      422
    );
  }

  const existing = await QuizAttempt.findOne({
    student: req.user.id,
    quiz: quiz._id,
  });

  if (existing) {
    return respondWithExistingAttempt(res, existing);
  }

  const startedAt = new Date();
  const expiresAt = new Date(
    startedAt.getTime() + quiz.durationMinutes * 60 * 1000
  );

  try {
    const created = await QuizAttempt.create({
      student: req.user.id,
      quiz: quiz._id,
      course: quiz.course,
      status: "in_progress",
      startedAt,
      expiresAt,
      submittedAt: null,
      answers: [],
      score: null,
      totalQuestions: quiz.snapshotQuestions.length,
      snapshotVersion: quiz.snapshotVersion,
    });

    return res.status(201).json({
      success: true,
      message: "Quiz attempt started.",
      data: {
        attempt: created.toSafeJSON(),
      },
    });
  } catch (err) {
    // Handle concurrent duplicate-key insert (unique { student, quiz } index)
    if (err?.code === 11000) {
      const recovered = await QuizAttempt.findOne({
        student: req.user.id,
        quiz: quiz._id,
      });
      if (recovered) {
        return respondWithExistingAttempt(res, recovered);
      }
    }
    throw err;
  }
}

export async function getStudentAttempt(req, res) {
  const quiz = await assertPublishedQuizAccess(req.params.quizId);

  const attempt = await QuizAttempt.findOne({
    student: req.user.id,
    quiz: quiz._id,
  });

  if (!attempt) {
    throw new AppError("Quiz attempt not found", 404);
  }

  return respondWithExistingAttempt(res, attempt);
}
