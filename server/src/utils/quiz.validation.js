import mongoose from "mongoose";
import { z } from "zod";

const objectIdSchema = z
  .string()
  .trim()
  .refine((val) => mongoose.isValidObjectId(val), {
    message: "Invalid MongoDB ObjectId",
  });

function hasUniqueIds(ids) {
  return new Set(ids).size === ids.length;
}

const titleSchema = z
  .string({ required_error: "Quiz title is required" })
  .trim()
  .min(3, "Quiz title must be at least 3 characters")
  .max(120, "Quiz title cannot exceed 120 characters");

const instructionsSchema = z
  .string()
  .trim()
  .max(1000, "Quiz instructions cannot exceed 1000 characters");

const durationMinutesSchema = z
  .number({
    required_error: "Quiz duration is required",
    invalid_type_error: "Quiz duration must be a whole number between 1 and 180",
  })
  .int("Quiz duration must be a whole number of minutes")
  .min(1, "Quiz duration must be at least 1 minute")
  .max(180, "Quiz duration cannot exceed 180 minutes");

const questionIdsArraySchema = z
  .array(objectIdSchema)
  .refine(hasUniqueIds, {
    message: "Duplicate question IDs are not allowed",
  });

export const createQuizSchema = z
  .object({
    title: titleSchema,
    instructions: instructionsSchema.optional(),
    durationMinutes: durationMinutesSchema,
    questionIds: questionIdsArraySchema.optional().default([]),
  })
  .strict();

export const updateQuizSchema = z
  .object({
    title: titleSchema.optional(),
    instructions: instructionsSchema.optional(),
    durationMinutes: durationMinutesSchema.optional(),
    questionIds: questionIdsArraySchema.optional(),
  })
  .strict()
  .refine(
    (data) =>
      data.title !== undefined ||
      data.instructions !== undefined ||
      data.durationMinutes !== undefined ||
      data.questionIds !== undefined,
    {
      message: "At least one editable field must be provided",
    }
  );

export const publishQuizSchema = z
  .object({
    questionIds: z
      .array(objectIdSchema)
      .min(1, "At least one approved question is required to publish a quiz")
      .refine(hasUniqueIds, {
        message: "Duplicate question IDs are not allowed",
      }),
  })
  .strict();
