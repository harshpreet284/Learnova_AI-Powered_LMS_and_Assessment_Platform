import { Router } from "express";
import {
  requireOwnedCourse,
  uploadMaterial,
} from "../controllers/material.controller.js";
import { requireAuth } from "../middleware/auth.middleware.js";
import { authorizeRoles } from "../middleware/role.middleware.js";
import { uploadSingleMaterial } from "../middleware/upload.middleware.js";

const router = Router();

// Verify authentication, instructor role, and course ownership BEFORE accepting file bytes
router.post(
  "/courses/:courseId/materials",
  requireAuth,
  authorizeRoles("instructor"),
  requireOwnedCourse,
  uploadSingleMaterial,
  uploadMaterial
);

export default router;
