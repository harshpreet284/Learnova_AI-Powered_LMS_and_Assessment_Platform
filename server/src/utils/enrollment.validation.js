import mongoose from "mongoose";
import { z } from "zod";

export const enrollmentObjectIdSchema = z
  .string({ required_error: "ID is required" })
  .trim()
  .refine((val) => mongoose.isValidObjectId(val), {
    message: "Invalid MongoDB ObjectId",
  });

/**
 * Enrollment creation accepts no client-controlled fields.
 * `student` comes from `req.user.id`, `course` from `:courseId`,
 * and `status`, `enrolledAt`, `completedAt` are strictly server-controlled.
 */
export const createEnrollmentSchema = z.object({}).strict();

export const enrollmentIdParamSchema = z
  .object({
    enrollmentId: enrollmentObjectIdSchema,
  })
  .strict();

export const courseIdParamSchema = z
  .object({
    courseId: enrollmentObjectIdSchema,
  })
  .strict();
