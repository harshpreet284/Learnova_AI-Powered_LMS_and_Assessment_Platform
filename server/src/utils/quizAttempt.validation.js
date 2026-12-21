import { z } from "zod";

const snapshotQuestionIdSchema = z
  .string({ required_error: "questionId is required" })
  .trim()
  .min(1, "questionId cannot be empty")
  .max(100, "questionId cannot exceed 100 characters")
  .regex(/^[A-Za-z0-9_-]+$/, "questionId contains invalid characters");

export const attemptAnswerSchema = z
  .object({
    questionId: snapshotQuestionIdSchema,
    selectedAnswer: z
      .string({ invalid_type_error: "selectedAnswer must be a string or null" })
      .max(300, "selectedAnswer cannot exceed 300 characters")
      .nullable(),
  })
  .strict();

export const startAttemptSchema = z.object({}).strict();

export const submitAttemptSchema = z
  .object({
    answers: z
      .array(attemptAnswerSchema, {
        required_error: "answers array is required",
      })
      .refine(
        (items) => {
          const ids = items.map((item) => item.questionId);
          return new Set(ids).size === ids.length;
        },
        {
          message: "Duplicate question IDs are not allowed in a submission",
        }
      ),
  })
  .strict();
