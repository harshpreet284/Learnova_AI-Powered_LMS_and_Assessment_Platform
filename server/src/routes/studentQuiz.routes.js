import { Router } from "express";
import {
  getPublishedQuizForStudent,
  listPublishedCourseQuizzes,
} from "../controllers/studentQuiz.controller.js";
import { requireAuth } from "../middleware/auth.middleware.js";
import { authorizeRoles } from "../middleware/role.middleware.js";

const router = Router();

router.get(
  "/student/courses/:courseId/quizzes",
  requireAuth,
  authorizeRoles("student"),
  listPublishedCourseQuizzes
);

router.get(
  "/student/quizzes/:quizId",
  requireAuth,
  authorizeRoles("student"),
  getPublishedQuizForStudent
);

export default router;
