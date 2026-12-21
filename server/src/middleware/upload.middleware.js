import multer from "multer";
import { env } from "../config/env.js";
import { AppError } from "../utils/appError.js";
import {
  ensureUploadDir,
  generateStoredFilename,
  getMaxUploadBytes,
  getValidatedExtension,
  isAllowedMimeForExtension,
} from "../utils/fileSecurity.js";

ensureUploadDir();

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => {
    try {
      cb(null, ensureUploadDir());
    } catch (err) {
      cb(err);
    }
  },
  filename: (_req, file, cb) => {
    try {
      const extension = getValidatedExtension(file.originalname);
      if (!extension) {
        return cb(
          new AppError(
            "Unsupported file format. Only PDF, DOC, and DOCX files are allowed.",
            400
          )
        );
      }
      return cb(null, generateStoredFilename(extension));
    } catch (err) {
      return cb(err);
    }
  },
});

function fileFilter(_req, file, cb) {
  const extension = getValidatedExtension(file.originalname);
  if (!extension) {
    return cb(
      new AppError(
        "Unsupported file format. Only PDF, DOC, and DOCX files are allowed.",
        400
      )
    );
  }

  if (!isAllowedMimeForExtension(extension, file.mimetype)) {
    return cb(
      new AppError("File MIME type does not match the file extension.", 400)
    );
  }

  return cb(null, true);
}

const multerUpload = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: getMaxUploadBytes(),
    files: 1,
  },
});

export function uploadSingleMaterial(req, res, next) {
  multerUpload.single("file")(req, res, (err) => {
    if (!err) {
      return next();
    }

    if (err instanceof multer.MulterError) {
      if (err.code === "LIMIT_FILE_SIZE") {
        return next(
          new AppError(
            `File exceeds the maximum allowed size of ${env.maxFileSizeMb} MB.`,
            413
          )
        );
      }
      if (err.code === "LIMIT_UNEXPECTED_FILE" || err.code === "LIMIT_FILE_COUNT") {
        return next(
          new AppError(
            "Upload exactly one document using the 'file' form field.",
            400
          )
        );
      }
      return next(new AppError(err.message || "File upload failed", 400));
    }

    return next(err);
  });
}
