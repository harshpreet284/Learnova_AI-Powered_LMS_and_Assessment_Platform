import mongoose from "mongoose";
import { assertActiveEnrollment } from "../middleware/requireEnrollment.js";
import { Course } from "../models/Course.js";
import { Material } from "../models/Material.js";
import { AppError } from "../utils/appError.js";
import { downloadMaterial } from "./material.controller.js";

const DEFAULT_MATERIALS_LIMIT = 100;
const MAX_MATERIALS_LIMIT = 200;

function serializeStudentMaterial(material) {
  return {
    id: String(material._id),
    courseId: String(material.course),
    originalFilename: material.originalFilename,
    mimeType: material.mimeType,
    extension: material.extension,
    sizeBytes: material.sizeBytes,
    createdAt: material.createdAt,
    updatedAt: material.updatedAt,
  };
}

export async function listStudentCourseMaterials(req, res) {
  const { courseId } = req.params;

  if (!mongoose.isValidObjectId(courseId)) {
    throw new AppError("Invalid course ID", 400);
  }

  const course = await Course.findOne({
    _id: courseId,
    published: true,
  }).select("_id");

  if (!course) {
    throw new AppError("Course not found", 404);
  }

  await assertActiveEnrollment(req.user.id, course._id);

  const requestedLimit = Number.parseInt(req.query.limit, 10);
  const limit = Number.isFinite(requestedLimit)
    ? Math.min(Math.max(requestedLimit, 1), MAX_MATERIALS_LIMIT)
    : DEFAULT_MATERIALS_LIMIT;

  const materials = await Material.find({ course: course._id })
    .sort({ createdAt: -1 })
    .limit(limit);

  return res.status(200).json({
    success: true,
    message: "Course materials retrieved successfully",
    data: {
      courseId: String(course._id),
      materials: materials.map(serializeStudentMaterial),
      limit,
    },
  });
}

export async function downloadStudentCourseMaterial(req, res, next) {
  const { courseId, materialId } = req.params;

  if (!mongoose.isValidObjectId(courseId)) {
    throw new AppError("Invalid course ID", 400);
  }

  if (!mongoose.isValidObjectId(materialId)) {
    throw new AppError("Invalid material ID", 400);
  }

  const course = await Course.findOne({
    _id: courseId,
    published: true,
  }).select("_id");

  if (!course) {
    throw new AppError("Course not found", 404);
  }

  await assertActiveEnrollment(req.user.id, course._id);

  const material = await Material.findOne({
    _id: materialId,
    course: course._id,
  }).select("+storedFilename");

  if (!material) {
    throw new AppError("Material not found", 404);
  }

  req.material = material;
  return downloadMaterial(req, res, next);
}
