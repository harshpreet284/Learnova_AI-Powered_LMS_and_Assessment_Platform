import { Router } from "express";
import {
  getStudentAttempt,
  startOrResumeAttempt,
} from "../controllers/studentAttempt.controller.js";
import { requireAuth } from "../middleware/auth.middleware.js";
import { authorizeRoles } from "../middleware/role.middleware.js";

const router = Router();

router.post(
  "/student/quizzes/:quizId/attempts",
  requireAuth,
  authorizeRoles("student"),
  startOrResumeAttempt
);

router.get(
  "/student/quizzes/:quizId/attempt",
  requireAuth,
  authorizeRoles("student"),
  getStudentAttempt
);

export default router;
