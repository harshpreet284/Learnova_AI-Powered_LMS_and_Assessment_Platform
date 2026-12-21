import { z } from "zod";
import { AppError } from "./appError.js";

export const generateQuestionsRequestSchema = z
  .object({
    count: z
      .number({
        required_error: "count is required",
        invalid_type_error: "count must be an integer between 1 and 20",
      })
      .int("count must be an integer")
      .min(1, "count must be at least 1")
      .max(20, "count cannot exceed 20"),
    difficulty: z
      .enum(["easy", "medium", "hard"], {
        errorMap: () => ({
          message: "difficulty must be easy, medium, or hard",
        }),
      })
      .default("medium"),
  })
  .strict();

const aiQuestionItemSchema = z.object({
  questionText: z
    .string()
    .trim()
    .min(10, "Question text must be at least 10 characters")
    .max(600, "Question text cannot exceed 600 characters"),
  options: z
    .array(
      z
        .string()
        .trim()
        .min(1, "Option cannot be empty")
        .max(300, "Option cannot exceed 300 characters")
    )
    .length(4, "Each MCQ must have exactly 4 options"),
  correctAnswer: z
    .string()
    .trim()
    .min(1, "Correct answer is required")
    .max(300, "Correct answer cannot exceed 300 characters"),
  explanation: z
    .string()
    .trim()
    .min(5, "Explanation must be at least 5 characters")
    .max(1000, "Explanation cannot exceed 1000 characters"),
});

const aiBatchSchema = z.object({
  questions: z.array(aiQuestionItemSchema).min(1),
});

function normalizeComparableText(text) {
  return String(text || "")
    .trim()
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s]/gu, "")
    .replace(/\s+/g, " ");
}

function tokenize(text) {
  return new Set(
    normalizeComparableText(text)
      .split(" ")
      .filter((word) => word.length > 2)
  );
}

function isNearDuplicate(textA, textB) {
  const normA = normalizeComparableText(textA);
  const normB = normalizeComparableText(textB);
  if (normA === normB) return true;

  const setA = tokenize(textA);
  const setB = tokenize(textB);
  if (setA.size < 4 || setB.size < 4) return false;

  let intersection = 0;
  for (const token of setA) {
    if (setB.has(token)) intersection += 1;
  }
  const union = setA.size + setB.size - intersection;
  return union > 0 && intersection / union >= 0.85;
}

function parseJsonSafely(rawText) {
  if (typeof rawText !== "string" || !rawText.trim()) {
    throw new AppError("AI service returned an empty response.", 502);
  }

  let candidate = rawText.trim();
  const fencedMatch = candidate.match(/^```(?:json)?\s*([\s\S]*?)\s*```$/i);
  if (fencedMatch?.[1]) {
    candidate = fencedMatch[1].trim();
  }

  try {
    return JSON.parse(candidate);
  } catch {
    throw new AppError(
      "AI service returned malformed JSON. No questions were saved.",
      502
    );
  }
}

export const updateQuestionSchema = z
  .object({
    questionText: z
      .string()
      .trim()
      .min(10, "Question text must be at least 10 characters")
      .max(600, "Question text cannot exceed 600 characters")
      .optional(),
    options: z
      .array(
        z
          .string()
          .trim()
          .min(1, "Option cannot be empty")
          .max(300, "Option cannot exceed 300 characters")
      )
      .length(4, "Each MCQ must have exactly 4 options")
      .optional(),
    correctAnswer: z
      .string()
      .trim()
      .min(1, "Correct answer is required")
      .max(300, "Correct answer cannot exceed 300 characters")
      .optional(),
    explanation: z
      .string()
      .trim()
      .min(5, "Explanation must be at least 5 characters")
      .max(1000, "Explanation cannot exceed 1000 characters")
      .optional(),
    difficulty: z
      .enum(["easy", "medium", "hard"], {
        errorMap: () => ({
          message: "difficulty must be easy, medium, or hard",
        }),
      })
      .optional(),
  })
  .strict()
  .refine(
    (data) =>
      data.questionText !== undefined ||
      data.options !== undefined ||
      data.correctAnswer !== undefined ||
      data.explanation !== undefined ||
      data.difficulty !== undefined,
    {
      message: "At least one editable field must be provided",
    }
  );

export function assertValidMcqState({ questionText, options, correctAnswer, explanation }) {
  if (!questionText || !explanation) {
    throw new AppError("Question text and explanation are required.", 422);
  }
  if (!Array.isArray(options) || options.length !== 4) {
    throw new AppError("MCQ questions must have exactly 4 options.", 422);
  }
  const normalizedOptions = options.map((opt) =>
    String(opt || "").trim().replace(/\s+/g, " ").toLowerCase()
  );
  if (new Set(normalizedOptions).size !== 4) {
    throw new AppError("MCQ options must be distinct.", 422);
  }
  const trimmedOptions = options.map((opt) => String(opt).trim());
  const trimmedAnswer = String(correctAnswer || "").trim();
  const matchCount = trimmedOptions.filter((opt) => opt === trimmedAnswer).length;
  if (matchCount !== 1) {
    throw new AppError(
      "Correct answer must exactly match one of the four options.",
      422
    );
  }
}

export function validateAiQuestionBatch(
  rawText,
  { expectedCount, requestedDifficulty }
) {
  const parsed = parseJsonSafely(rawText);
  const batchResult = aiBatchSchema.safeParse(parsed);

  if (!batchResult.success) {
    throw new AppError(
      "AI output did not match the required question schema. No questions were saved.",
      502
    );
  }

  const rawQuestions = batchResult.data.questions;
  const validated = [];

  for (const item of rawQuestions) {
    const normalizedOptions = item.options.map((opt) =>
      opt.trim().replace(/\s+/g, " ").toLowerCase()
    );
    if (new Set(normalizedOptions).size !== 4) {
      throw new AppError(
        "AI generated a question with duplicate options. No questions were saved.",
        502
      );
    }

    const trimmedOptions = item.options.map((opt) => opt.trim());
    const trimmedAnswer = item.correctAnswer.trim();
    const matchingCount = trimmedOptions.filter(
      (opt) => opt === trimmedAnswer
    ).length;

    if (matchingCount !== 1) {
      throw new AppError(
        "AI generated a question whose correct answer does not match exactly one option. No questions were saved.",
        502
      );
    }

    const duplicateInBatch = validated.some((existing) =>
      isNearDuplicate(existing.questionText, item.questionText)
    );
    if (duplicateInBatch) {
      throw new AppError(
        "AI generated duplicate or near-duplicate questions in the batch. No questions were saved.",
        502
      );
    }

    // Never trust model-supplied IDs, ownership, source refs, or review/publish status.
    validated.push({
      questionText: item.questionText.trim(),
      questionType: "mcq",
      options: trimmedOptions,
      correctAnswer: trimmedAnswer,
      explanation: item.explanation.trim(),
      difficulty: requestedDifficulty,
      reviewStatus: "draft",
      generatedByAI: true,
    });
  }

  if (validated.length !== expectedCount) {
    throw new AppError(
      `AI returned ${validated.length} valid questions instead of the requested ${expectedCount}. No questions were saved.`,
      502
    );
  }

  return validated;
}
