import { Router } from "express";
import {
  enrollStudentInCourse,
  getStudentEnrollmentById,
  listCourseEnrollments,
  listStudentEnrollments,
} from "../controllers/enrollment.controller.js";
import { requireOwnedCourse } from "../controllers/material.controller.js";
import { requireAuth } from "../middleware/auth.middleware.js";
import { authorizeRoles } from "../middleware/role.middleware.js";

const router = Router();

router.post(
  "/student/courses/:courseId/enroll",
  requireAuth,
  authorizeRoles("student"),
  enrollStudentInCourse
);

router.get(
  "/student/enrollments",
  requireAuth,
  authorizeRoles("student"),
  listStudentEnrollments
);

router.get(
  "/student/enrollments/:enrollmentId",
  requireAuth,
  authorizeRoles("student"),
  getStudentEnrollmentById
);

router.get(
  "/courses/:courseId/enrollments",
  requireAuth,
  authorizeRoles("instructor"),
  requireOwnedCourse,
  listCourseEnrollments
);

export default router;
