import { Router } from "express";
import {
  deleteMaterial,
  downloadMaterial,
  getMaterialById,
  listCourseMaterials,
  requireOwnedCourse,
  requireOwnedMaterial,
  uploadMaterial,
} from "../controllers/material.controller.js";
import { requireAuth } from "../middleware/auth.middleware.js";
import { authorizeRoles } from "../middleware/role.middleware.js";
import { uploadSingleMaterial } from "../middleware/upload.middleware.js";

const router = Router();

// Course-scoped material routes (verify auth, role, and ownership before file upload)
router.post(
  "/courses/:courseId/materials",
  requireAuth,
  authorizeRoles("instructor"),
  requireOwnedCourse,
  uploadSingleMaterial,
  uploadMaterial
);

router.get(
  "/courses/:courseId/materials",
  requireAuth,
  authorizeRoles("instructor"),
  requireOwnedCourse,
  listCourseMaterials
);

// More specific /download route registered before /:materialId
router.get(
  "/materials/:materialId/download",
  requireAuth,
  authorizeRoles("instructor"),
  requireOwnedMaterial,
  downloadMaterial
);

router.get(
  "/materials/:materialId",
  requireAuth,
  authorizeRoles("instructor"),
  requireOwnedMaterial,
  getMaterialById
);

router.delete(
  "/materials/:materialId",
  requireAuth,
  authorizeRoles("instructor"),
  requireOwnedMaterial,
  deleteMaterial
);

export default router;
