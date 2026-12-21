import fs from "node:fs";
import fsp from "node:fs/promises";
import mongoose from "mongoose";
import { Course } from "../models/Course.js";
import { Material } from "../models/Material.js";
import { extractAndPersistMaterialText } from "../services/documentExtraction.service.js";
import { AppError } from "../utils/appError.js";
import {
  removeFileSafely,
  resolveSafeUploadPath,
  sanitizeOriginalFilename,
  validateUploadedFile,
} from "../utils/fileSecurity.js";

function buildContentDisposition(originalFilename) {
  const safeName = sanitizeOriginalFilename(originalFilename).replace(
    /[\r\n"]/g,
    ""
  );
  const asciiFallback =
    safeName
      .replace(/[^\x20-\x7e]/g, "_")
      .replace(/[\\/;]/g, "_")
      .trim() || "document";
  const utf8Encoded = encodeURIComponent(safeName).replace(
    /['()*]/g,
    (ch) => `%${ch.charCodeAt(0).toString(16).toUpperCase()}`
  );

  return `attachment; filename="${asciiFallback}"; filename*=UTF-8''${utf8Encoded}`;
}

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

export async function requireOwnedMaterial(req, _res, next) {
  const { materialId } = req.params;

  if (!mongoose.isValidObjectId(materialId)) {
    return next(new AppError("Invalid material ID", 400));
  }

  const material = await Material.findById(materialId).select("+storedFilename");
  if (!material) {
    return next(new AppError("Material not found", 404));
  }

  const course = await Course.findById(material.course);
  const ownsMaterial = String(material.instructor) === String(req.user.id);
  const ownsCourse = course && String(course.instructor) === String(req.user.id);

  if (!ownsMaterial || !ownsCourse) {
    return next(
      new AppError(
        "Forbidden: you do not have permission to access this material",
        403
      )
    );
  }

  req.material = material;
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

export async function listCourseMaterials(req, res) {
  const materials = await Material.find({ course: req.course._id }).sort({
    createdAt: -1,
  });

  return res.status(200).json({
    success: true,
    message: "Course materials retrieved successfully",
    data: {
      materials: materials.map((material) => material.toSafeJSON()),
    },
  });
}

export function getMaterialById(req, res) {
  return res.status(200).json({
    success: true,
    message: "Material retrieved successfully",
    data: {
      material: req.material.toSafeJSON(),
    },
  });
}

export async function downloadMaterial(req, res, next) {
  const material = req.material;

  let safePath;
  try {
    safePath = resolveSafeUploadPath(material.storedFilename);
  } catch (err) {
    return next(err);
  }

  let stats;
  try {
    stats = await fsp.stat(safePath);
  } catch (err) {
    if (err.code === "ENOENT") {
      return next(new AppError("Material file not found", 404));
    }
    return next(new AppError("Unable to access material file", 500));
  }

  if (!stats.isFile()) {
    return next(new AppError("Material file not found", 404));
  }

  res.setHeader("Content-Type", material.mimeType);
  res.setHeader(
    "Content-Disposition",
    buildContentDisposition(material.originalFilename)
  );
  res.setHeader("Content-Length", String(stats.size));
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("Cache-Control", "private, no-store");

  const stream = fs.createReadStream(safePath);
  stream.on("error", () => {
    if (!res.headersSent) {
      return next(new AppError("Unable to read material file", 500));
    }
    res.destroy();
  });

  stream.pipe(res);
  return undefined;
}

export async function deleteMaterial(req, res, next) {
  // DB-first atomic delete prevents exposing a ghost Material whose file is gone.
  const deleted = await Material.findOneAndDelete({
    _id: req.material._id,
    instructor: req.user.id,
  }).select("+storedFilename");

  if (!deleted) {
    return next(new AppError("Material not found", 404));
  }

  if (deleted.storedFilename) {
    try {
      const safePath = resolveSafeUploadPath(deleted.storedFilename);
      await removeFileSafely(safePath);
    } catch {
      console.error(
        `[material] Deleted DB record ${String(deleted._id)} but could not resolve stored file for cleanup.`
      );
    }
  }

  return res.status(200).json({
    success: true,
    message: "Material deleted successfully",
    data: {
      materialId: String(deleted._id),
    },
  });
}
