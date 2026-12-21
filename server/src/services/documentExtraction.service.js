import fsp from "node:fs/promises";
import JSZip from "jszip";
import mammoth from "mammoth";
import {
  FormatError,
  InvalidPDFException,
  PDFParse,
  PasswordException,
} from "pdf-parse";
import { env } from "../config/env.js";
import { Material } from "../models/Material.js";
import { AppError } from "../utils/appError.js";
import { resolveSafeUploadPath } from "../utils/fileSecurity.js";

const EXTRACTION_TIMEOUT_MS = 15000;
const MAX_DOCX_ENTRIES = 2000;
const MAX_DOCX_UNCOMPRESSED_BYTES = 50 * 1024 * 1024; // 50 MB zip-bomb guard

function sanitizeErrorMessage(err, fallback) {
  if (err instanceof AppError && err.message) {
    return err.message.slice(0, 500);
  }
  return fallback;
}

function withTimeout(promise, timeoutMs, message) {
  let timer;
  const timeoutPromise = new Promise((_, reject) => {
    timer = setTimeout(() => {
      reject(new AppError(message, 422));
    }, timeoutMs);
  });

  return Promise.race([promise, timeoutPromise]).finally(() => {
    clearTimeout(timer);
  });
}

export function normalizeAndBoundText(
  rawText,
  maxLength = env.maxExtractedTextLength
) {
  if (typeof rawText !== "string") {
    throw new AppError(
      "No readable text could be extracted from this document.",
      422
    );
  }

  // Normalize line endings, remove unusable control chars (keep \n and \t),
  // collapse excessive blank lines while preserving normal document formatting.
  const cleaned = rawText
    .replace(/\r\n?/g, "\n")
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "")
    .replace(/\n{3,}/g, "\n\n")
    .trim();

  if (!cleaned) {
    throw new AppError(
      "No readable text could be extracted from this document.",
      422
    );
  }

  if (cleaned.length > maxLength) {
    return {
      text: cleaned.slice(0, maxLength),
      textTruncated: true,
    };
  }

  return {
    text: cleaned,
    textTruncated: false,
  };
}

export async function extractPdfText(buffer) {
  const parser = new PDFParse({ data: new Uint8Array(buffer) });
  try {
    const result = await parser.getText();
    if (Array.isArray(result?.pages)) {
      return result.pages.map((page) => page?.text || "").join("\n\n");
    }
    return (result?.text || "").replace(/^--\s*\d+\s+of\s+\d+\s*--$/gm, "");
  } catch (err) {
    if (err instanceof PasswordException) {
      throw new AppError(
        "Encrypted or password-protected PDF files cannot be processed.",
        422
      );
    }
    if (err instanceof InvalidPDFException || err instanceof FormatError) {
      throw new AppError(
        "The uploaded PDF file appears to be corrupted or malformed.",
        422
      );
    }
    throw new AppError(
      "Unable to extract text from this PDF document.",
      422
    );
  } finally {
    try {
      await parser.destroy();
    } catch {
      // Ignore cleanup errors on malformed PDFs
    }
  }
}

export async function verifyDocxArchive(buffer) {
  let zip;
  try {
    zip = await JSZip.loadAsync(buffer, { checkCRC32: false });
  } catch {
    throw new AppError(
      "The uploaded DOCX file appears to be corrupted or invalid.",
      422
    );
  }

  const entryNames = Object.keys(zip.files);
  if (entryNames.length === 0 || entryNames.length > MAX_DOCX_ENTRIES) {
    throw new AppError(
      "The uploaded DOCX archive structure is invalid or too large.",
      422
    );
  }

  const hasContentTypes = Boolean(zip.file("[Content_Types].xml"));
  const documentEntry = zip.file("word/document.xml");

  if (!hasContentTypes || !documentEntry) {
    throw new AppError(
      "The uploaded file is not a valid DOCX document (missing required OOXML structure).",
      422
    );
  }

  // Bound total uncompressed size to guard against archive decompression bombs
  let totalUncompressed = 0;
  for (const name of entryNames) {
    const entry = zip.files[name];
    const reportedSize = entry?._data?.uncompressedSize;
    if (typeof reportedSize === "number" && reportedSize > 0) {
      totalUncompressed += reportedSize;
      if (totalUncompressed > MAX_DOCX_UNCOMPRESSED_BYTES) {
        throw new AppError(
          "The uploaded DOCX document exceeds safe decompressed size limits.",
          422
        );
      }
    }
  }

  // Confirm word/document.xml is readable and non-empty
  const docXml = await documentEntry.async("uint8array");
  if (!docXml || docXml.byteLength === 0) {
    throw new AppError(
      "The uploaded DOCX document contains no readable content.",
      422
    );
  }
}

export async function extractDocxText(buffer) {
  await verifyDocxArchive(buffer);

  try {
    const result = await mammoth.extractRawText({ buffer });
    return result?.value || "";
  } catch {
    throw new AppError(
      "Unable to extract text from this DOCX document.",
      422
    );
  }
}

export async function extractTextFromBuffer({ buffer, extension }) {
  const normalizedExt =
    typeof extension === "string" ? extension.toLowerCase() : "";

  let rawText;
  if (normalizedExt === ".pdf") {
    rawText = await extractPdfText(buffer);
  } else if (normalizedExt === ".docx") {
    rawText = await extractDocxText(buffer);
  } else if (normalizedExt === ".doc") {
    throw new AppError(
      "Legacy .doc text extraction is not supported in this MVP. Please upload a .docx or .pdf file instead.",
      422
    );
  } else {
    throw new AppError("Unsupported document format for text extraction.", 422);
  }

  return normalizeAndBoundText(rawText);
}

export async function extractAndPersistMaterialText(materialId) {
  // Atomic claim ensures concurrent callers cannot process the same Material twice
  const claimed = await Material.findOneAndUpdate(
    { _id: materialId, extractionStatus: "pending" },
    { $set: { extractionStatus: "processing", extractionError: "" } },
    { returnDocument: "after" }
  ).select("+storedFilename");

  if (!claimed) {
    return null;
  }

  try {
    const safePath = resolveSafeUploadPath(claimed.storedFilename);
    const buffer = await fsp.readFile(safePath);

    const { text, textTruncated } = await withTimeout(
      extractTextFromBuffer({ buffer, extension: claimed.extension }),
      EXTRACTION_TIMEOUT_MS,
      "Document text extraction timed out."
    );

    const updated = await Material.findByIdAndUpdate(
      claimed._id,
      {
        $set: {
          extractedText: text,
          textTruncated,
          extractionStatus: "processed",
          extractionError: "",
        },
      },
      { returnDocument: "after" }
    );

    return updated;
  } catch (err) {
    const safeMessage = sanitizeErrorMessage(
      err,
      "Document text extraction failed."
    );

    const failed = await Material.findByIdAndUpdate(
      claimed._id,
      {
        $set: {
          extractedText: "",
          textTruncated: false,
          extractionStatus: "failed",
          extractionError: safeMessage,
        },
      },
      { returnDocument: "after" }
    );

    return failed;
  }
}
