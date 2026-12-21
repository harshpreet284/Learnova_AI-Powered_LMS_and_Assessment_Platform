import { Router } from "express";
import { requireOwnedCourse } from "../controllers/material.controller.js";
import {
  getInstructorCourseResults,
  getStudentAttempts,
  getStudentProgress,
  getStudentQuizResult,
} from "../controllers/results.controller.js";
import { requireAuth } from "../middleware/auth.middleware.js";
import { authorizeRoles } from "../middleware/role.middleware.js";

const router = Router();

router.get(
  "/student/quizzes/:quizId/result",
  requireAuth,
  authorizeRoles("student"),
  getStudentQuizResult
);

router.get(
  "/student/attempts",
  requireAuth,
  authorizeRoles("student"),
  getStudentAttempts
);

router.get(
  "/student/progress",
  requireAuth,
  authorizeRoles("student"),
  getStudentProgress
);

router.get(
  "/courses/:courseId/results",
  requireAuth,
  authorizeRoles("instructor"),
  requireOwnedCourse,
  getInstructorCourseResults
);

export default router;
