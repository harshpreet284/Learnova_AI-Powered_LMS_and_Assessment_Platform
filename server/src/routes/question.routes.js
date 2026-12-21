import { Router } from "express";
import { requireOwnedCourse } from "../controllers/material.controller.js";
import { generateQuestionsForMaterial } from "../controllers/question.controller.js";
import { requireAuth } from "../middleware/auth.middleware.js";
import { authorizeRoles } from "../middleware/role.middleware.js";
import { validateBody } from "../utils/auth.validation.js";
import { generateQuestionsRequestSchema } from "../utils/question.validation.js";

const router = Router();

router.post(
  "/courses/:courseId/materials/:materialId/generate-questions",
  requireAuth,
  authorizeRoles("instructor"),
  requireOwnedCourse,
  validateBody(generateQuestionsRequestSchema),
  generateQuestionsForMaterial
);

export default router;
