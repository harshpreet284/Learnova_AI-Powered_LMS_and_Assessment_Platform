import mongoose from "mongoose";
import { env } from "../config/env.js";

export const ALLOWED_EXTENSIONS = [".pdf", ".doc", ".docx"];
export const ALLOWED_MIME_TYPES = [
  "application/pdf",
  "application/msword",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
];
export const EXTRACTION_STATUSES = [
  "pending",
  "processing",
  "processed",
  "failed",
];

const materialSchema = new mongoose.Schema(
  {
    course: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Course",
      required: [true, "Course reference is required"],
      index: true,
    },
    instructor: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: [true, "Instructor reference is required"],
      index: true,
    },
    originalFilename: {
      type: String,
      required: [true, "Original filename is required"],
      trim: true,
      maxlength: [255, "Original filename cannot exceed 255 characters"],
    },
    storedFilename: {
      type: String,
      required: [true, "Stored filename is required"],
      unique: true,
      select: false,
    },
    mimeType: {
      type: String,
      required: [true, "MIME type is required"],
      enum: {
        values: ALLOWED_MIME_TYPES,
        message: "Unsupported file MIME type",
      },
    },
    extension: {
      type: String,
      required: [true, "File extension is required"],
      lowercase: true,
      enum: {
        values: ALLOWED_EXTENSIONS,
        message: "Only PDF, DOC, and DOCX files are supported",
      },
    },
    sizeBytes: {
      type: Number,
      required: [true, "File size is required"],
      min: [1, "Uploaded file cannot be empty"],
    },
    extractedText: {
      type: String,
      default: "",
      maxlength: [
        env.maxExtractedTextLength,
        `Extracted text cannot exceed ${env.maxExtractedTextLength} characters`,
      ],
      select: false,
    },
    textTruncated: {
      type: Boolean,
      default: false,
    },
    extractionStatus: {
      type: String,
      enum: {
        values: EXTRACTION_STATUSES,
        message: "Invalid extraction status",
      },
      default: "pending",
      required: true,
    },
    extractionError: {
      type: String,
      default: "",
      maxlength: [500, "Extraction error cannot exceed 500 characters"],
    },
  },
  {
    timestamps: true,
  }
);

materialSchema.index({ course: 1, createdAt: -1 });
materialSchema.index({ instructor: 1, course: 1 });

materialSchema.methods.toSafeJSON = function toSafeJSON() {
  const courseId =
    this.course && typeof this.course === "object" && "_id" in this.course
      ? String(this.course._id)
      : String(this.course);

  return {
    id: String(this._id),
    courseId,
    originalFilename: this.originalFilename,
    mimeType: this.mimeType,
    extension: this.extension,
    sizeBytes: this.sizeBytes,
    extractionStatus: this.extractionStatus,
    extractionError: this.extractionError || null,
    textTruncated: Boolean(this.textTruncated),
    createdAt: this.createdAt,
    updatedAt: this.updatedAt,
  };
};

export const Material = mongoose.model("Material", materialSchema);
