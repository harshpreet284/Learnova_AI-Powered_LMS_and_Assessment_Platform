import { Router } from "express";
import {
  getStudentAttempt,
  startOrResumeAttempt,
  submitStudentAttempt,
} from "../controllers/studentAttempt.controller.js";
import { requireAuth } from "../middleware/auth.middleware.js";
import { authorizeRoles } from "../middleware/role.middleware.js";
import { validateBody } from "../utils/auth.validation.js";
import { submitAttemptSchema } from "../utils/quizAttempt.validation.js";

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

router.post(
  "/student/quizzes/:quizId/attempts/submit",
  requireAuth,
  authorizeRoles("student"),
  validateBody(submitAttemptSchema),
  submitStudentAttempt
);

export default router;
