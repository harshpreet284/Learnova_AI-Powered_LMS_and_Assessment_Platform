import crypto from "node:crypto";
import fs from "node:fs";
import fsp from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { env } from "../config/env.js";
import { AppError } from "./appError.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

// Private server-side storage outside publicly served frontend directories
export const UPLOAD_DIR = path.resolve(__dirname, "../../uploads");

export const FILE_TYPE_RULES = {
  ".pdf": {
    mimeTypes: ["application/pdf"],
    matchesSignature(header) {
      // %PDF-
      return (
        header.length >= 5 &&
        header[0] === 0x25 &&
        header[1] === 0x50 &&
        header[2] === 0x44 &&
        header[3] === 0x46 &&
        header[4] === 0x2d
      );
    },
  },
  ".doc": {
    mimeTypes: ["application/msword"],
    matchesSignature(header) {
      // OLE2 Compound Binary File: D0 CF 11 E0 A1 B1 1A E1
      return (
        header.length >= 8 &&
        header[0] === 0xd0 &&
        header[1] === 0xcf &&
        header[2] === 0x11 &&
        header[3] === 0xe0 &&
        header[4] === 0xa1 &&
        header[5] === 0xb1 &&
        header[6] === 0x1a &&
        header[7] === 0xe1
      );
    },
  },
  ".docx": {
    mimeTypes: [
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    ],
    matchesSignature(header) {
      // ZIP local file header / empty archive / spanned archive (PK\x03\x04, PK\x05\x06, PK\x07\x08)
      return (
        header.length >= 4 &&
        header[0] === 0x50 &&
        header[1] === 0x4b &&
        ((header[2] === 0x03 && header[3] === 0x04) ||
          (header[2] === 0x05 && header[3] === 0x06) ||
          (header[2] === 0x07 && header[3] === 0x08))
      );
    },
  },
};

export function getMaxUploadBytes() {
  return env.maxFileSizeMb * 1024 * 1024;
}

export function ensureUploadDir() {
  fs.mkdirSync(UPLOAD_DIR, { recursive: true });
  return UPLOAD_DIR;
}

export function sanitizeOriginalFilename(rawName) {
  if (typeof rawName !== "string") {
    return "document";
  }
  const base = path.basename(rawName.replace(/\\/g, "/"));
  const cleaned = base
    .replace(/[\u0000-\u001f\u007f]/g, "")
    .replace(/\s+/g, " ")
    .trim();
  return (cleaned || "document").slice(0, 255);
}

export function getValidatedExtension(filename) {
  if (typeof filename !== "string") return null;
  const ext = path.extname(filename).toLowerCase();
  return Object.hasOwn(FILE_TYPE_RULES, ext) ? ext : null;
}

export function isAllowedMimeForExtension(extension, mimeType) {
  const rule = FILE_TYPE_RULES[extension];
  if (!rule || typeof mimeType !== "string") return false;
  return rule.mimeTypes.includes(mimeType.trim().toLowerCase());
}

export function generateStoredFilename(extension) {
  const normalized =
    typeof extension === "string" ? extension.toLowerCase() : "";
  if (!Object.hasOwn(FILE_TYPE_RULES, normalized)) {
    throw new AppError("Unsupported file type", 400);
  }
  return `${crypto.randomUUID()}${normalized}`;
}

export function resolveSafeUploadPath(storedFilename) {
  if (
    typeof storedFilename !== "string" ||
    !storedFilename ||
    storedFilename.includes("\0") ||
    storedFilename.includes("/") ||
    storedFilename.includes("\\") ||
    storedFilename === "." ||
    storedFilename === ".."
  ) {
    throw new AppError("Invalid storage reference", 400);
  }

  const baseName = path.basename(storedFilename);
  if (baseName !== storedFilename) {
    throw new AppError("Invalid storage reference", 400);
  }

  const resolved = path.resolve(UPLOAD_DIR, baseName);
  const relative = path.relative(UPLOAD_DIR, resolved);

  if (
    !relative ||
    relative.startsWith("..") ||
    path.isAbsolute(relative)
  ) {
    throw new AppError("Invalid storage reference", 400);
  }

  return resolved;
}

async function readFileHeader(filePath, length = 8) {
  const handle = await fsp.open(filePath, "r");
  try {
    const buffer = Buffer.alloc(length);
    const { bytesRead } = await handle.read(buffer, 0, length, 0);
    return buffer.subarray(0, bytesRead);
  } finally {
    await handle.close();
  }
}

export async function validateUploadedFile({
  filePath,
  originalFilename,
  mimeType,
  sizeBytes,
}) {
  const extension = getValidatedExtension(originalFilename);
  if (!extension) {
    throw new AppError(
      "Unsupported file format. Only PDF, DOC, and DOCX files are allowed.",
      400
    );
  }

  if (!isAllowedMimeForExtension(extension, mimeType)) {
    throw new AppError(
      "File MIME type does not match the file extension.",
      400
    );
  }

  if (!Number.isFinite(sizeBytes) || sizeBytes <= 0) {
    throw new AppError("Uploaded file cannot be empty.", 400);
  }

  const maxBytes = getMaxUploadBytes();
  if (sizeBytes > maxBytes) {
    throw new AppError(
      `File exceeds the maximum allowed size of ${env.maxFileSizeMb} MB.`,
      413
    );
  }

  const header = await readFileHeader(filePath, 8);
  const rule = FILE_TYPE_RULES[extension];
  if (!rule.matchesSignature(header)) {
    throw new AppError(
      "Invalid or corrupted file signature for the selected document type.",
      400
    );
  }

  return {
    extension,
    mimeType: mimeType.trim().toLowerCase(),
    originalFilename: sanitizeOriginalFilename(originalFilename),
    sizeBytes,
  };
}

export async function removeFileSafely(filePath) {
  if (!filePath) return;
  try {
    const resolved = path.resolve(filePath);
    const relative = path.relative(UPLOAD_DIR, resolved);
    if (relative && !relative.startsWith("..") && !path.isAbsolute(relative)) {
      await fsp.unlink(resolved);
    }
  } catch (err) {
    if (err.code !== "ENOENT") {
      console.error("[upload] Failed to clean up temporary file:", err.message);
    }
  }
}
