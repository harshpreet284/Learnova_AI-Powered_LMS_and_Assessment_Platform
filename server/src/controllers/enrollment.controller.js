import mongoose from "mongoose";
import { Course } from "../models/Course.js";
import { Enrollment } from "../models/Enrollment.js";
import { AppError } from "../utils/appError.js";
import {
  courseIdParamSchema,
  createEnrollmentSchema,
  enrollmentIdParamSchema,
} from "../utils/enrollment.validation.js";

const DEFAULT_ENROLLMENTS_LIMIT = 100;
const MAX_ENROLLMENTS_LIMIT = 200;

function serializeStudentEnrollment(enrollment) {
  const courseDoc = enrollment.course;
  const hasPopulatedCourse =
    courseDoc && typeof courseDoc === "object" && "_id" in courseDoc;

  return {
    id: String(enrollment._id),
    courseId: hasPopulatedCourse ? String(courseDoc._id) : String(courseDoc),
    status: enrollment.status,
    enrolledAt: enrollment.enrolledAt,
    completedAt: enrollment.completedAt || null,
    course: hasPopulatedCourse
      ? {
          id: String(courseDoc._id),
          title: courseDoc.title,
          description: courseDoc.description,
          published: Boolean(courseDoc.published),
        }
      : null,
  };
}

function serializeInstructorEnrollment(enrollment) {
  const studentDoc = enrollment.student;
  const hasPopulatedStudent =
    studentDoc && typeof studentDoc === "object" && "_id" in studentDoc;

  return {
    id: String(enrollment._id),
    courseId: String(enrollment.course),
    status: enrollment.status,
    enrolledAt: enrollment.enrolledAt,
    completedAt: enrollment.completedAt || null,
    student: {
      id: hasPopulatedStudent ? String(studentDoc._id) : String(studentDoc),
      name: hasPopulatedStudent ? studentDoc.name || "Student" : "Student",
    },
  };
}

export async function enrollStudentInCourse(req, res) {
  if (
    req.body &&
    typeof req.body === "object" &&
    Object.keys(req.body).length > 0
  ) {
    const parsedBody = createEnrollmentSchema.safeParse(req.body);
    if (!parsedBody.success) {
      const errors = parsedBody.error.issues.map((issue) => ({
        field: issue.path.join(".") || "body",
        message: issue.message,
      }));
      throw new AppError("Validation failed", 422, errors);
    }
  }

  const parsedParams = courseIdParamSchema.safeParse(req.params);
  if (!parsedParams.success) {
    throw new AppError("Invalid course ID", 400);
  }

  const { courseId } = parsedParams.data;

  // Only published courses can accept new enrollments.
  const course = await Course.findOne({
    _id: courseId,
    published: true,
  }).select("_id");

  if (!course) {
    throw new AppError("Course not found", 404);
  }

  const existing = await Enrollment.findOne({
    student: req.user.id,
    course: course._id,
  }).select("_id");

  if (existing) {
    throw new AppError("Student is already enrolled in this course.", 409);
  }

  try {
    const enrollment = await Enrollment.create({
      student: req.user.id,
      course: course._id,
      status: "active",
      completedAt: null,
    });

    return res.status(201).json({
      success: true,
      message: "Enrolled in course successfully.",
      data: {
        enrollment: enrollment.toSafeJSON(),
      },
    });
  } catch (err) {
    // Handle concurrent duplicate-key race (unique { student, course } index).
    if (err?.code === 11000) {
      throw new AppError("Student is already enrolled in this course.", 409);
    }
    throw err;
  }
}

export async function listStudentEnrollments(req, res) {
  const enrollments = await Enrollment.find({
    student: req.user.id,
  })
    .populate("course", "title description published")
    .sort({ enrolledAt: -1, createdAt: -1 });

  return res.status(200).json({
    success: true,
    message: "Student enrollments retrieved successfully.",
    data: {
      enrollments: enrollments.map(serializeStudentEnrollment),
    },
  });
}

export async function getStudentEnrollmentById(req, res) {
  const parsedParams = enrollmentIdParamSchema.safeParse(req.params);
  if (!parsedParams.success) {
    throw new AppError("Invalid enrollment ID", 400);
  }

  const { enrollmentId } = parsedParams.data;

  if (!mongoose.isValidObjectId(enrollmentId)) {
    throw new AppError("Invalid enrollment ID", 400);
  }

  // Scope strictly by both enrollment ID and authenticated student ID.
  const enrollment = await Enrollment.findOne({
    _id: enrollmentId,
    student: req.user.id,
  }).populate("course", "title description published");

  if (!enrollment) {
    throw new AppError("Enrollment not found", 404);
  }

  return res.status(200).json({
    success: true,
    message: "Enrollment retrieved successfully.",
    data: {
      enrollment: serializeStudentEnrollment(enrollment),
    },
  });
}

export async function listCourseEnrollments(req, res) {
  const requestedLimit = Number.parseInt(req.query.limit, 10);
  const limit = Number.isFinite(requestedLimit)
    ? Math.min(Math.max(requestedLimit, 1), MAX_ENROLLMENTS_LIMIT)
    : DEFAULT_ENROLLMENTS_LIMIT;

  const enrollments = await Enrollment.find({
    course: req.course._id,
  })
    .populate("student", "name")
    .sort({ enrolledAt: -1, createdAt: -1 })
    .limit(limit);

  return res.status(200).json({
    success: true,
    message: "Course enrollments retrieved successfully.",
    data: {
      courseId: String(req.course._id),
      enrollments: enrollments.map(serializeInstructorEnrollment),
      limit,
    },
  });
}
