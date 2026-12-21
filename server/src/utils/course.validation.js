import { z } from "zod";

const titleSchema = z
  .string({ required_error: "Course title is required" })
  .trim()
  .min(3, "Course title must be at least 3 characters")
  .max(120, "Course title cannot exceed 120 characters");

const descriptionSchema = z
  .string({ required_error: "Course description is required" })
  .trim()
  .min(10, "Course description must be at least 10 characters")
  .max(2000, "Course description cannot exceed 2000 characters");

export const createCourseSchema = z
  .object({
    title: titleSchema,
    description: descriptionSchema,
  })
  .strict();

export const updateCourseSchema = z
  .object({
    title: titleSchema.optional(),
    description: descriptionSchema.optional(),
  })
  .strict()
  .refine(
    (data) => data.title !== undefined || data.description !== undefined,
    {
      message: "At least one field (title or description) must be provided",
    }
  );

export const publishCourseSchema = z
  .object({
    published: z.boolean({
      required_error: "Publication status (published) is required",
      invalid_type_error: "Publication status (published) must be a boolean",
    }),
  })
  .strict();
