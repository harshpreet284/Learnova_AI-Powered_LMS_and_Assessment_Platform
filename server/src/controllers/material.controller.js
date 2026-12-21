import mongoose from "mongoose";
import { Course } from "../models/Course.js";
import { Material } from "../models/Material.js";
import { extractAndPersistMaterialText } from "../services/documentExtraction.service.js";
import { AppError } from "../utils/appError.js";
import {
  removeFileSafely,
  validateUploadedFile,
} from "../utils/fileSecurity.js";

export async function requireOwnedCourse(req, _res, next) {
  const { courseId } = req.params;

  if (!mongoose.isValidObjectId(courseId)) {
    return next(new AppError("Invalid course ID", 400));
  }

  const course = await Course.findById(courseId);
  if (!course) {
    return next(new AppError("Course not found", 404));
  }

  if (String(course.instructor) !== String(req.user.id)) {
    return next(
      new AppError(
        "Forbidden: you do not have permission to manage materials for this course",
        403
      )
    );
  }

  req.course = course;
  return next();
}

export async function uploadMaterial(req, res, next) {
  const file = req.file;
  if (!file) {
    return next(
      new AppError(
        "Please attach a PDF, DOC, or DOCX file using the 'file' field.",
        400
      )
    );
  }

  let material = null;

  try {
    const validated = await validateUploadedFile({
      filePath: file.path,
      originalFilename: file.originalname,
      mimeType: file.mimetype,
      sizeBytes: file.size,
    });

    material = await Material.create({
      course: req.course._id,
      instructor: req.user.id,
      originalFilename: validated.originalFilename,
      storedFilename: file.filename,
      mimeType: validated.mimeType,
      extension: validated.extension,
      sizeBytes: validated.sizeBytes,
      extractedText: "",
      textTruncated: false,
      extractionStatus: "pending",
      extractionError: "",
    });
  } catch (err) {
    await removeFileSafely(file.path);
    return next(err);
  }

  // Extract inline with timeout guard; failure marks extractionStatus="failed"
  // safely without crashing the request or claiming extraction succeeded.
  const extractedMaterial = await extractAndPersistMaterialText(material._id);
  const finalMaterial = extractedMaterial || material;

  const message =
    finalMaterial.extractionStatus === "processed"
      ? "Material uploaded and text extracted successfully."
      : finalMaterial.extractionStatus === "failed"
        ? "Material uploaded, but text extraction failed."
        : "Material uploaded successfully. Text extraction is pending.";

  return res.status(201).json({
    success: true,
    message,
    data: {
      material: finalMaterial.toSafeJSON(),
    },
  });
}
