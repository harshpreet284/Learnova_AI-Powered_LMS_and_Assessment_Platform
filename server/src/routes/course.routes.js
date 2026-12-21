import { Router } from "express";
import {
  createCourse,
  getCourseById,
  listPublishedCourses,
  listTeachingCourses,
  publishCourse,
  updateCourse,
} from "../controllers/course.controller.js";
import { requireAuth } from "../middleware/auth.middleware.js";
import { authorizeRoles } from "../middleware/role.middleware.js";
import { validateBody } from "../utils/auth.validation.js";
import {
  createCourseSchema,
  publishCourseSchema,
  updateCourseSchema,
} from "../utils/course.validation.js";

const router = Router();

// Register static paths before parameterized /:courseId routes
router.get(
  "/teaching/me",
  requireAuth,
  authorizeRoles("instructor"),
  listTeachingCourses
);

router.post(
  "/",
  requireAuth,
  authorizeRoles("instructor"),
  validateBody(createCourseSchema),
  createCourse
);

router.get("/", requireAuth, listPublishedCourses);

router.get("/:courseId", requireAuth, getCourseById);

router.put(
  "/:courseId",
  requireAuth,
  authorizeRoles("instructor"),
  validateBody(updateCourseSchema),
  updateCourse
);

router.patch(
  "/:courseId/publish",
  requireAuth,
  authorizeRoles("instructor"),
  validateBody(publishCourseSchema),
  publishCourse
);

export default router;
