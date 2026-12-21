import mongoose from "mongoose";
import { Material } from "../models/Material.js";
import { Question } from "../models/Question.js";
import { generateDraftQuestionsFromMaterial } from "../services/questionGeneration.service.js";
import { AppError } from "../utils/appError.js";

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
