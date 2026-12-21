import crypto from "node:crypto";
import mongoose from "mongoose";
import { assertActiveEnrollment } from "../middleware/requireEnrollment.js";
import { Course } from "../models/Course.js";
import { Quiz } from "../models/Quiz.js";
import { QuizAttempt } from "../models/QuizAttempt.js";
import { AppError } from "../utils/appError.js";
import { startAttemptSchema } from "../utils/quizAttempt.validation.js";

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

/**
 * Unbiased Fisher-Yates shuffle returning a new array without mutating input.
 * Uses Node.js `crypto.randomInt` by default; accepts an injectable RNG for
 * deterministic unit testing.
 */
export function shuffleArray(items, randomIntFn = crypto.randomInt) {
  const result = Array.isArray(items) ? [...items] : [];
  for (let i = result.length - 1; i > 0; i -= 1) {
    const j = randomIntFn(0, i + 1);
    const tmp = result[i];
    result[i] = result[j];
    result[j] = tmp;
  }
  return result;
}

/**
 * Builds an attempt snapshot from a quiz's published snapshot.
 *
 * Canonical `questionId`s (`q-<version>-<index>`) are assigned before shuffling
 * so existing submission contracts and scoring remain exact. When `randomize`
 * is true (new attempts), both question order and each question's option order
 * are independently shuffled without mutating `quiz.snapshotQuestions`.
 */
export function buildAttemptSnapshotFromQuiz(
  quiz,
  { randomize = false, randomIntFn = crypto.randomInt } = {}
) {
  const mapped = quiz.snapshotQuestions.map((item, index) => ({
    questionId: `q-${quiz.snapshotVersion}-${index + 1}`,
    questionText: item.questionText,
    questionType: item.questionType || "mcq",
    options: Array.isArray(item.options)
      ? randomize
        ? shuffleArray(item.options, randomIntFn)
        : [...item.options]
      : [],
    correctAnswer: item.correctAnswer,
  }));

  return randomize ? shuffleArray(mapped, randomIntFn) : mapped;
}

/**
 * Resolves the authoritative snapshot to validate and score an attempt against.
 *
 * 1. Preferred (Task 7.9+): Use the immutable `attempt.attemptSnapshot` captured
 *    when the attempt started, completely independent of later quiz edits,
 *    unpublication, or republication.
 * 2. Legacy fallback: For attempts created before `attemptSnapshot` existed,
 *    fall back to `quiz.snapshotQuestions` ONLY when `snapshotVersion` still matches.
 */
function resolveAttemptSnapshot(attempt, quiz) {
  let rawSnapshot = null;

  if (
    Array.isArray(attempt.attemptSnapshot) &&
    attempt.attemptSnapshot.length > 0
  ) {
    rawSnapshot = attempt.attemptSnapshot;
  } else {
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

    if (attempt.snapshotVersion !== quiz.snapshotVersion) {
      throw new AppError(
        "Quiz content changed since this attempt started. Submission rejected.",
        409
      );
    }

    rawSnapshot = buildAttemptSnapshotFromQuiz(quiz);
  }

  if (rawSnapshot.length !== attempt.totalQuestions) {
    throw new AppError(
      "Quiz attempt snapshot is inconsistent and cannot be scored safely.",
      409
    );
  }

  const snapshotMap = new Map();
  for (const item of rawSnapshot) {
    if (
      !item ||
      typeof item.questionId !== "string" ||
      !item.questionId.trim() ||
      !Array.isArray(item.options) ||
      item.options.length !== 4 ||
      !item.options.includes(item.correctAnswer)
    ) {
      throw new AppError(
        "Quiz attempt snapshot is invalid and cannot be scored safely.",
        409
      );
    }

    if (snapshotMap.has(item.questionId)) {
      throw new AppError(
        "Quiz attempt snapshot contains duplicate question IDs.",
        409
      );
    }

    snapshotMap.set(item.questionId, item);
  }

  return snapshotMap;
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

  const { quizId } = req.params;
  if (!mongoose.isValidObjectId(quizId)) {
    throw new AppError("Invalid quiz ID", 400);
  }

  // Allow recovering an existing attempt even if the quiz was later unpublished.
  const existing = await QuizAttempt.findOne({
    student: req.user.id,
    quiz: quizId,
  });

  if (existing) {
    return respondWithExistingAttempt(res, existing);
  }

  // New attempts strictly require a published quiz in a published course
  // AND an active enrollment for the authenticated student.
  const quiz = await assertPublishedQuizAccess(quizId);
  await assertActiveEnrollment(req.user.id, quiz.course);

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

  const attemptSnapshot = buildAttemptSnapshotFromQuiz(quiz, {
    randomize: true,
  });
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
      totalQuestions: attemptSnapshot.length,
      snapshotVersion: quiz.snapshotVersion,
      attemptSnapshot,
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

function serializeSafeAttemptQuestions(attempt) {
  if (
    attempt.status !== "in_progress" ||
    !attempt.expiresAt ||
    Date.now() > attempt.expiresAt.getTime()
  ) {
    return [];
  }

  if (!Array.isArray(attempt.attemptSnapshot)) {
    return [];
  }

  return attempt.attemptSnapshot.map((item) => ({
    questionId: item.questionId,
    questionText: item.questionText,
    questionType: item.questionType || "mcq",
    options: Array.isArray(item.options) ? [...item.options] : [],
  }));
}

export async function getStudentAttempt(req, res) {
  const { quizId } = req.params;
  if (!mongoose.isValidObjectId(quizId)) {
    throw new AppError("Invalid quiz ID", 400);
  }

  // Existing attempts remain recoverable even after a quiz/course is unpublished
  // or enrollment status changes.
  const quiz = await Quiz.findById(quizId).select("_id title");
  if (!quiz) {
    throw new AppError("Quiz not found", 404);
  }

  const attempt = await QuizAttempt.findOne({
    student: req.user.id,
    quiz: quiz._id,
  }).select("+attemptSnapshot");

  if (!attempt) {
    throw new AppError("Quiz attempt not found", 404);
  }

  const isActive =
    attempt.status === "in_progress" &&
    attempt.expiresAt &&
    Date.now() <= attempt.expiresAt.getTime();

  return res.status(200).json({
    success: true,
    message:
      attempt.status === "in_progress"
        ? isActive
          ? "Existing quiz attempt retrieved."
          : "Quiz attempt has expired."
        : `Quiz attempt already ${attempt.status}.`,
    data: {
      attempt: attempt.toSafeJSON(),
      quizTitle: quiz.title,
      ...(isActive
        ? { questions: serializeSafeAttemptQuestions(attempt) }
        : {}),
    },
  });
}

export async function submitStudentAttempt(req, res) {
  const { quizId } = req.params;
  const { answers: submittedAnswers } = req.validatedBody;

  if (!mongoose.isValidObjectId(quizId)) {
    throw new AppError("Invalid quiz ID", 400);
  }

  const quiz = await Quiz.findById(quizId).select("+snapshotQuestions");
  if (!quiz) {
    throw new AppError("Quiz not found", 404);
  }

  const attempt = await QuizAttempt.findOne({
    student: req.user.id,
    quiz: quiz._id,
  }).select("+attemptSnapshot");

  if (!attempt) {
    throw new AppError("Quiz attempt not found", 404);
  }

  if (attempt.status === "submitted") {
    throw new AppError("Quiz attempt has already been submitted.", 409);
  }

  if (attempt.status === "expired") {
    throw new AppError(
      "Quiz attempt has expired and can no longer be submitted.",
      409
    );
  }

  const now = new Date();
  if (now.getTime() > attempt.expiresAt.getTime()) {
    await QuizAttempt.findOneAndUpdate(
      { _id: attempt._id, student: req.user.id, status: "in_progress" },
      { $set: { status: "expired" } }
    );
    throw new AppError(
      "Quiz attempt has expired and can no longer be submitted.",
      409
    );
  }

  const snapshotMap = resolveAttemptSnapshot(attempt, quiz);

  const submittedMap = new Map();
  for (const entry of submittedAnswers) {
    const snapshotItem = snapshotMap.get(entry.questionId);
    if (!snapshotItem) {
      throw new AppError(
        `Question '${entry.questionId}' does not belong to this quiz attempt.`,
        422
      );
    }

    if (entry.selectedAnswer !== null) {
      if (!snapshotItem.options.includes(entry.selectedAnswer)) {
        throw new AppError(
          `Selected answer for '${entry.questionId}' is not a valid option.`,
          422
        );
      }
    }

    submittedMap.set(entry.questionId, entry.selectedAnswer);
  }

  // Missing questions count as unanswered (null) and earn 0 points.
  let score = 0;
  const normalizedAnswers = [];
  for (const [questionId, snapshotItem] of snapshotMap.entries()) {
    const selectedAnswer = submittedMap.has(questionId)
      ? submittedMap.get(questionId)
      : null;

    if (
      selectedAnswer !== null &&
      selectedAnswer === snapshotItem.correctAnswer
    ) {
      score += 1;
    }

    normalizedAnswers.push({ questionId, selectedAnswer });
  }

  const totalQuestions = snapshotMap.size;

  // Conditional atomic update guarantees exactly one submission can win under concurrency.
  const updated = await QuizAttempt.findOneAndUpdate(
    {
      _id: attempt._id,
      student: req.user.id,
      status: "in_progress",
      expiresAt: { $gte: now },
    },
    {
      $set: {
        answers: normalizedAnswers,
        score,
        totalQuestions,
        status: "submitted",
        submittedAt: now,
      },
    },
    { returnDocument: "after", runValidators: true }
  );

  if (!updated) {
    throw new AppError(
      "Quiz attempt could not be submitted because it is already submitted or expired.",
      409
    );
  }

  return res.status(200).json({
    success: true,
    message: "Quiz attempt submitted successfully.",
    data: {
      attempt: updated.toSafeJSON(),
    },
  });
}
