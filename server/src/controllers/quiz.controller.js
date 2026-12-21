import mongoose from "mongoose";
import { Question } from "../models/Question.js";
import { Quiz } from "../models/Quiz.js";
import { AppError } from "../utils/appError.js";
import { publishQuizSchema } from "../utils/quiz.validation.js";

async function getOwnedQuizOrThrow(quizId, userId) {
  if (!mongoose.isValidObjectId(quizId)) {
    throw new AppError("Invalid quiz ID", 400);
  }

  const quiz = await Quiz.findById(quizId);
  if (!quiz) {
    throw new AppError("Quiz not found", 404);
  }

  if (String(quiz.instructor) !== String(userId)) {
    throw new AppError(
      "Forbidden: you do not have permission to access this quiz",
      403
    );
  }

  return quiz;
}

/**
 * Verifies every question ID exists, belongs to the specified course,
 * belongs to the instructor, and has reviewStatus === "approved".
 * Rejects the entire operation if any question is ineligible.
 */
async function assertEligibleApprovedQuestions(questionIds, courseId, instructorId) {
  if (!Array.isArray(questionIds) || questionIds.length === 0) {
    return;
  }

  const uniqueIds = [...new Set(questionIds.map((id) => String(id)))];
  if (uniqueIds.length !== questionIds.length) {
    throw new AppError("Duplicate question IDs are not allowed.", 422);
  }

  const found = await Question.find({
    _id: { $in: uniqueIds },
    course: courseId,
    instructor: instructorId,
    reviewStatus: "approved",
  }).select("_id");

  if (found.length !== uniqueIds.length) {
    throw new AppError(
      "One or more selected questions do not exist, do not belong to this course, or are not approved.",
      422
    );
  }
}

export async function createQuiz(req, res) {
  const { title, instructions, durationMinutes, questionIds } = req.validatedBody;

  if (questionIds.length > 0) {
    await assertEligibleApprovedQuestions(
      questionIds,
      req.course._id,
      req.user.id
    );
  }

  const quiz = await Quiz.create({
    title,
    instructions: instructions || "",
    durationMinutes,
    course: req.course._id,
    instructor: req.user.id,
    questions: questionIds,
    status: "draft",
    publishedAt: null,
  });

  return res.status(201).json({
    success: true,
    message: "Quiz created successfully.",
    data: {
      quiz: quiz.toSafeJSON(),
    },
  });
}

export async function listCourseQuizzes(req, res) {
  const quizzes = await Quiz.find({
    course: req.course._id,
    instructor: req.user.id,
  }).sort({ createdAt: -1 });

  return res.status(200).json({
    success: true,
    message: "Course quizzes retrieved successfully.",
    data: {
      quizzes: quizzes.map((quiz) => quiz.toSafeJSON()),
    },
  });
}

export async function getQuizById(req, res) {
  const quiz = await getOwnedQuizOrThrow(req.params.quizId, req.user.id);

  return res.status(200).json({
    success: true,
    message: "Quiz retrieved successfully.",
    data: {
      quiz: quiz.toSafeJSON(),
    },
  });
}

export async function updateQuiz(req, res) {
  const quiz = await getOwnedQuizOrThrow(req.params.quizId, req.user.id);

  if (quiz.status !== "draft") {
    throw new AppError(
      "Only draft quizzes can be updated. Unpublish the quiz first.",
      409
    );
  }

  const updates = req.validatedBody;

  if (updates.questionIds !== undefined) {
    await assertEligibleApprovedQuestions(
      updates.questionIds,
      quiz.course,
      req.user.id
    );
    quiz.questions = updates.questionIds;
  }

  if (updates.title !== undefined) {
    quiz.title = updates.title;
  }
  if (updates.instructions !== undefined) {
    quiz.instructions = updates.instructions;
  }
  if (updates.durationMinutes !== undefined) {
    quiz.durationMinutes = updates.durationMinutes;
  }

  await quiz.save();

  return res.status(200).json({
    success: true,
    message: "Quiz updated successfully.",
    data: {
      quiz: quiz.toSafeJSON(),
    },
  });
}

export async function publishQuizAtomically({
  quizId,
  instructorId,
  requestedQuestionIds = null,
}) {
  if (!mongoose.isValidObjectId(quizId)) {
    throw new AppError("Invalid quiz ID", 400);
  }

  const session = await mongoose.startSession();
  try {
    session.startTransaction();

    const quiz = await Quiz.findById(quizId).session(session);
    if (!quiz) {
      throw new AppError("Quiz not found", 404);
    }

    if (String(quiz.instructor) !== String(instructorId)) {
      throw new AppError(
        "Forbidden: you do not have permission to access this quiz",
        403
      );
    }

    if (quiz.status === "published") {
      throw new AppError("Quiz is already published.", 409);
    }

    const questionIdsToUse =
      requestedQuestionIds !== null
        ? requestedQuestionIds.map((id) => String(id))
        : quiz.questions.map((id) => String(id));

    if (questionIdsToUse.length === 0) {
      throw new AppError(
        "At least one approved question is required to publish a quiz.",
        422
      );
    }

    const uniqueIds = [...new Set(questionIdsToUse)];
    if (uniqueIds.length !== questionIdsToUse.length) {
      throw new AppError("Duplicate question IDs are not allowed.", 422);
    }

    // Revalidate question eligibility inside the same transaction immediately before publishing.
    const questionDocs = await Question.find({
      _id: { $in: uniqueIds },
      course: quiz.course,
      instructor: instructorId,
      reviewStatus: "approved",
    }).session(session);

    if (questionDocs.length !== uniqueIds.length) {
      throw new AppError(
        "One or more selected questions do not exist, do not belong to this course, or are not approved.",
        422
      );
    }

    const docMap = new Map(questionDocs.map((doc) => [String(doc._id), doc]));
    const snapshotQuestions = uniqueIds.map((id) => {
      const q = docMap.get(id);
      return {
        sourceQuestionId: q._id,
        questionText: q.questionText,
        questionType: q.questionType,
        options: [...q.options],
        correctAnswer: q.correctAnswer,
        explanation: q.explanation || "",
      };
    });

    // Conditional update prevents concurrent publish requests from overwriting state.
    const updatedQuiz = await Quiz.findOneAndUpdate(
      { _id: quiz._id, instructor: instructorId, status: "draft" },
      {
        $set: {
          questions: uniqueIds,
          snapshotQuestions,
          status: "published",
          publishedAt: new Date(),
        },
        $inc: { snapshotVersion: 1 },
      },
      { session, returnDocument: "after", runValidators: true }
    );

    if (!updatedQuiz) {
      throw new AppError("Quiz is already published.", 409);
    }

    await session.commitTransaction();
    return updatedQuiz;
  } catch (err) {
    if (session.inTransaction()) {
      await session.abortTransaction();
    }
    throw err;
  } finally {
    await session.endSession();
  }
}

export async function publishQuiz(req, res) {
  const hasBody =
    req.body &&
    typeof req.body === "object" &&
    Object.keys(req.body).length > 0;

  let requestedQuestionIds = null;
  if (hasBody) {
    const parsed = publishQuizSchema.safeParse(req.body);
    if (!parsed.success) {
      const errors = parsed.error.issues.map((issue) => ({
        field: issue.path.join(".") || "body",
        message: issue.message,
      }));
      throw new AppError("Validation failed", 422, errors);
    }
    requestedQuestionIds = parsed.data.questionIds;
  }

  const updatedQuiz = await publishQuizAtomically({
    quizId: req.params.quizId,
    instructorId: req.user.id,
    requestedQuestionIds,
  });

  return res.status(200).json({
    success: true,
    message: "Quiz published successfully.",
    data: {
      quiz: updatedQuiz.toSafeJSON(),
    },
  });
}

export async function unpublishQuiz(req, res) {
  if (
    req.body &&
    typeof req.body === "object" &&
    Object.keys(req.body).length > 0
  ) {
    throw new AppError(
      "Unpublish does not accept request body fields.",
      422
    );
  }

  const quiz = await getOwnedQuizOrThrow(req.params.quizId, req.user.id);

  if (quiz.status !== "published") {
    throw new AppError("Quiz is already a draft.", 409);
  }

  quiz.status = "draft";
  quiz.publishedAt = null;
  await quiz.save();

  return res.status(200).json({
    success: true,
    message: "Quiz unpublished successfully.",
    data: {
      quiz: quiz.toSafeJSON(),
    },
  });
}
