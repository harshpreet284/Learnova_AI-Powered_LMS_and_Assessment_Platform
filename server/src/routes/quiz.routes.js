import { Router } from "express";
import { requireOwnedCourse } from "../controllers/material.controller.js";
import {
  createQuiz,
  getQuizById,
  listCourseQuizzes,
  publishQuiz,
  unpublishQuiz,
  updateQuiz,
} from "../controllers/quiz.controller.js";
import { requireAuth } from "../middleware/auth.middleware.js";
import { authorizeRoles } from "../middleware/role.middleware.js";
import { validateBody } from "../utils/auth.validation.js";
import { createQuizSchema, updateQuizSchema } from "../utils/quiz.validation.js";

const router = Router();

// Course-scoped quiz routes (instructor-only)
router.post(
  "/courses/:courseId/quizzes",
  requireAuth,
  authorizeRoles("instructor"),
  requireOwnedCourse,
  validateBody(createQuizSchema),
  createQuiz
);

router.get(
  "/courses/:courseId/quizzes",
  requireAuth,
  authorizeRoles("instructor"),
  requireOwnedCourse,
  listCourseQuizzes
);

// Specific action routes registered before parameterized /:quizId
router.patch(
  "/quizzes/:quizId/publish",
  requireAuth,
  authorizeRoles("instructor"),
  publishQuiz
);

router.patch(
  "/quizzes/:quizId/unpublish",
  requireAuth,
  authorizeRoles("instructor"),
  unpublishQuiz
);

router.get(
  "/quizzes/:quizId",
  requireAuth,
  authorizeRoles("instructor"),
  getQuizById
);

router.patch(
  "/quizzes/:quizId",
  requireAuth,
  authorizeRoles("instructor"),
  validateBody(updateQuizSchema),
  updateQuiz
);

export default router;
