import { Router } from "express";
import { requireOwnedCourse } from "../controllers/material.controller.js";
import {
  approveQuestion,
  generateQuestionsForMaterial,
  listCourseQuestions,
  rejectQuestion,
  updateQuestion,
} from "../controllers/question.controller.js";
import { requireAuth } from "../middleware/auth.middleware.js";
import { authorizeRoles } from "../middleware/role.middleware.js";
import { validateBody } from "../utils/auth.validation.js";
import {
  generateQuestionsRequestSchema,
  updateQuestionSchema,
} from "../utils/question.validation.js";

const router = Router();

router.post(
  "/courses/:courseId/materials/:materialId/generate-questions",
  requireAuth,
  authorizeRoles("instructor"),
  requireOwnedCourse,
  validateBody(generateQuestionsRequestSchema),
  generateQuestionsForMaterial
);

router.get(
  "/courses/:courseId/questions",
  requireAuth,
  authorizeRoles("instructor"),
  requireOwnedCourse,
  listCourseQuestions
);

router.put(
  "/courses/:courseId/questions/:questionId",
  requireAuth,
  authorizeRoles("instructor"),
  requireOwnedCourse,
  validateBody(updateQuestionSchema),
  updateQuestion
);

router.patch(
  "/courses/:courseId/questions/:questionId/approve",
  requireAuth,
  authorizeRoles("instructor"),
  requireOwnedCourse,
  approveQuestion
);

router.patch(
  "/courses/:courseId/questions/:questionId/reject",
  requireAuth,
  authorizeRoles("instructor"),
  requireOwnedCourse,
  rejectQuestion
);

export default router;
