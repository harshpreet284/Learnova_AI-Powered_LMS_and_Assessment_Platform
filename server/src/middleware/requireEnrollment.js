import mongoose from "mongoose";
import { Enrollment } from "../models/Enrollment.js";
import { AppError } from "../utils/appError.js";

/**
 * Verifies that the authenticated student has an active enrollment in the course.
 * Reusable by both Express middleware and controllers that resolve `courseId`
 * from another resource (such as a Quiz).
 */
export async function assertActiveEnrollment(studentId, courseId) {
  if (!studentId) {
    throw new AppError("Authentication required", 401);
  }

  if (!mongoose.isValidObjectId(courseId)) {
    throw new AppError("Invalid course ID", 400);
  }

  const enrollment = await Enrollment.findOne({
    student: studentId,
    course: courseId,
    status: "active",
  });

  if (!enrollment) {
    throw new AppError(
      "Forbidden: active enrollment in this course is required.",
      403
    );
  }

  return enrollment;
}

/**
 * Express middleware enforcing active student enrollment for course-scoped routes.
 * Never reads student ID from params or body — always uses `req.user.id`.
 */
export async function requireEnrollment(req, _res, next) {
  try {
    if (!req.user?.id) {
      throw new AppError("Authentication required", 401);
    }

    if (req.user.role !== "student") {
      throw new AppError(
        "Forbidden: student role is required to access this resource.",
        403
      );
    }

    const courseId = req.course?._id || req.params.courseId;
    req.enrollment = await assertActiveEnrollment(req.user.id, courseId);
    next();
  } catch (err) {
    next(err);
  }
}
