import mongoose from "mongoose";
import { Material } from "../models/Material.js";
import {
  QUESTION_REVIEW_STATUSES,
  Question,
} from "../models/Question.js";
import { generateDraftQuestionsFromMaterial } from "../services/questionGeneration.service.js";
import { AppError } from "../utils/appError.js";
import { assertValidMcqState } from "../utils/question.validation.js";

export async function insertQuestionsAtomically(docsToInsert) {
  const session = await mongoose.startSession();
  try {
    session.startTransaction();
    const created = await Question.insertMany(docsToInsert, {
      session,
      ordered: true,
    });
    await session.commitTransaction();
    return created;
  } catch (err) {
    if (session.inTransaction()) {
      await session.abortTransaction();
    }
    throw err;
  } finally {
    await session.endSession();
  }
}

async function getOwnedCourseQuestionOrThrow(courseId, questionId, userId) {
  if (!mongoose.isValidObjectId(questionId)) {
    throw new AppError("Invalid question ID", 400);
  }

  const question = await Question.findById(questionId);
  if (!question) {
    throw new AppError("Question not found", 404);
  }

  if (String(question.course) !== String(courseId)) {
    throw new AppError("Question does not belong to this course", 404);
  }

  if (String(question.instructor) !== String(userId)) {
    throw new AppError(
      "Forbidden: you do not have permission to manage this question",
      403
    );
  }

  return question;
}

export async function generateQuestionsForMaterial(req, res) {
  const { materialId } = req.params;
  const { count, difficulty } = req.validatedBody;

  if (!mongoose.isValidObjectId(materialId)) {
    throw new AppError("Invalid material ID", 400);
  }

  const material = await Material.findById(materialId).select("+extractedText");
  if (!material) {
    throw new AppError("Material not found", 404);
  }

  if (String(material.course) !== String(req.course._id)) {
    throw new AppError("Material does not belong to this course", 404);
  }

  if (String(material.instructor) !== String(req.user.id)) {
    throw new AppError(
      "Forbidden: you do not have permission to generate questions from this material",
      403
    );
  }

  if (material.extractionStatus !== "processed") {
    throw new AppError(
      "Text extraction must be completed successfully before generating questions.",
      422
    );
  }

  if (
    typeof material.extractedText !== "string" ||
    !material.extractedText.trim()
  ) {
    throw new AppError(
      "No extracted text is available for this material.",
      422
    );
  }

  const { questions, model } = await generateDraftQuestionsFromMaterial({
    sourceText: material.extractedText,
    count,
    difficulty,
  });

  const now = new Date();
  const docsToInsert = questions.map((question) => ({
    course: req.course._id,
    material: material._id,
    instructor: req.user.id,
    questionText: question.questionText,
    questionType: "mcq",
    options: question.options,
    correctAnswer: question.correctAnswer,
    explanation: question.explanation,
    difficulty: question.difficulty,
    reviewStatus: "draft",
    generatedByAI: true,
    generationMetadata: {
      source: "gemini",
      model: model || "",
      generatedAt: now,
    },
  }));

  // All-or-nothing persistence: response is sent only after the transaction commits.
  const created = await insertQuestionsAtomically(docsToInsert);

  return res.status(201).json({
    success: true,
    message: `${created.length} draft ${created.length === 1 ? "question" : "questions"} generated successfully.`,
    data: {
      count: created.length,
      questions: created.map((question) => question.toSafeJSON()),
    },
  });
}

export async function listCourseQuestions(req, res) {
  const filter = {
    course: req.course._id,
    instructor: req.user.id,
  };

  if (req.query.reviewStatus !== undefined) {
    const status = String(req.query.reviewStatus).trim().toLowerCase();
    if (!QUESTION_REVIEW_STATUSES.includes(status)) {
      throw new AppError(
        "Invalid reviewStatus filter. Must be draft, approved, or rejected.",
        422
      );
    }
    filter.reviewStatus = status;
  }

  if (req.query.materialId !== undefined) {
    const materialId = String(req.query.materialId).trim();
    if (!mongoose.isValidObjectId(materialId)) {
      throw new AppError("Invalid materialId filter", 400);
    }
    filter.material = materialId;
  }

  const questions = await Question.find(filter).sort({ createdAt: -1 });

  return res.status(200).json({
    success: true,
    message: "Course questions retrieved successfully",
    data: {
      questions: questions.map((question) => question.toSafeJSON()),
    },
  });
}

export async function updateQuestion(req, res) {
  const question = await getOwnedCourseQuestionOrThrow(
    req.course._id,
    req.params.questionId,
    req.user.id
  );

  const updates = req.validatedBody;
  const nextQuestionText =
    updates.questionText !== undefined
      ? updates.questionText
      : question.questionText;
  const nextOptions =
    updates.options !== undefined ? updates.options : question.options;
  const nextCorrectAnswer =
    updates.correctAnswer !== undefined
      ? updates.correctAnswer
      : question.correctAnswer;
  const nextExplanation =
    updates.explanation !== undefined
      ? updates.explanation
      : question.explanation;
  const nextDifficulty =
    updates.difficulty !== undefined ? updates.difficulty : question.difficulty;

  assertValidMcqState({
    questionText: nextQuestionText,
    options: nextOptions,
    correctAnswer: nextCorrectAnswer,
    explanation: nextExplanation,
  });

  question.questionText = nextQuestionText;
  question.options = nextOptions;
  question.correctAnswer = nextCorrectAnswer;
  question.explanation = nextExplanation;
  question.difficulty = nextDifficulty;

  // Editing an approved or rejected question resets it to draft for explicit re-review.
  const resetToDraft = question.reviewStatus !== "draft";
  if (resetToDraft) {
    question.reviewStatus = "draft";
  }

  await question.save();

  return res.status(200).json({
    success: true,
    message: resetToDraft
      ? "Question updated and returned to draft for re-review."
      : "Question updated successfully.",
    data: {
      question: question.toSafeJSON(),
    },
  });
}

export async function approveQuestion(req, res) {
  const question = await getOwnedCourseQuestionOrThrow(
    req.course._id,
    req.params.questionId,
    req.user.id
  );

  if (question.reviewStatus !== "draft") {
    throw new AppError(
      `Only draft questions can be approved (current status: ${question.reviewStatus}). Edit the question first to return it to draft.`,
      409
    );
  }

  assertValidMcqState({
    questionText: question.questionText,
    options: question.options,
    correctAnswer: question.correctAnswer,
    explanation: question.explanation,
  });

  question.reviewStatus = "approved";
  await question.save();

  return res.status(200).json({
    success: true,
    message: "Question approved successfully.",
    data: {
      question: question.toSafeJSON(),
    },
  });
}

export async function rejectQuestion(req, res) {
  const question = await getOwnedCourseQuestionOrThrow(
    req.course._id,
    req.params.questionId,
    req.user.id
  );

  if (question.reviewStatus !== "draft") {
    throw new AppError(
      `Only draft questions can be rejected (current status: ${question.reviewStatus}).`,
      409
    );
  }

  question.reviewStatus = "rejected";
  await question.save();

  return res.status(200).json({
    success: true,
    message: "Question rejected successfully.",
    data: {
      question: question.toSafeJSON(),
    },
  });
}
