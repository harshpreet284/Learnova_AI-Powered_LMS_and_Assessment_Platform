import { Router } from "express";
import {
  downloadStudentCourseMaterial,
  listStudentCourseMaterials,
} from "../controllers/studentMaterial.controller.js";
import { requireAuth } from "../middleware/auth.middleware.js";
import { authorizeRoles } from "../middleware/role.middleware.js";

const router = Router();

router.get(
  "/student/courses/:courseId/materials",
  requireAuth,
  authorizeRoles("student"),
  listStudentCourseMaterials
);

router.get(
  "/student/courses/:courseId/materials/:materialId/download",
  requireAuth,
  authorizeRoles("student"),
  downloadStudentCourseMaterial
);

export default router;
