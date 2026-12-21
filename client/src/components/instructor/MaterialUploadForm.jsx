import { useRef, useState } from "react";
import { AlertCircle, FileUp } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  ALLOWED_MATERIAL_EXTENSIONS,
  MAX_MATERIAL_SIZE_BYTES,
} from "@/services/material.service";

function getExtension(filename) {
  if (typeof filename !== "string") return "";
  const dotIndex = filename.lastIndexOf(".");
  return dotIndex >= 0 ? filename.slice(dotIndex).toLowerCase() : "";
}

function validateSelectedFile(file) {
  if (!file) {
    return "Please select a PDF, DOC, or DOCX file to upload.";
  }

  const ext = getExtension(file.name);
  if (!ALLOWED_MATERIAL_EXTENSIONS.includes(ext)) {
    return "Unsupported file type. Only PDF, DOC, and DOCX files are allowed.";
  }

  if (file.size <= 0) {
    return "The selected file is empty and cannot be uploaded.";
  }

  if (file.size > MAX_MATERIAL_SIZE_BYTES) {
    return "File exceeds the maximum allowed size of 10 MB.";
  }

  return "";
}

export default function MaterialUploadForm({ onUpload, disabled = false }) {
  const inputRef = useRef(null);
  const [selectedFile, setSelectedFile] = useState(null);
  const [error, setError] = useState("");
  const [uploading, setUploading] = useState(false);

  const handleFileChange = (event) => {
    const file = event.target.files?.[0] || null;
    setSelectedFile(file);
    setError(file ? validateSelectedFile(file) : "");
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (uploading || disabled) return;

    const validationError = validateSelectedFile(selectedFile);
    if (validationError) {
      setError(validationError);
      return;
    }

    setError("");
    setUploading(true);
    try {
      await onUpload(selectedFile);
      setSelectedFile(null);
      if (inputRef.current) {
        inputRef.current.value = "";
      }
    } catch (err) {
      if (!err?.status) {
        setError(
          "Unable to reach the server. Please check your connection and try again."
        );
      } else {
        setError(err.message || "File upload failed. Please try again.");
      }
    } finally {
      setUploading(false);
    }
  };

  return (
    <Card>
      <CardHeader className="pb-4">
        <CardTitle className="text-base">Upload study material</CardTitle>
        <CardDescription>
          Upload PDF, DOC, or DOCX files up to 10 MB. Text is extracted automatically from readable PDF and DOCX documents. Legacy DOC files are stored but not extracted in this MVP, and scanned/image-only PDFs without embedded text cannot be extracted.
        </CardDescription>
      </CardHeader>

      <CardContent>
        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          {error && (
            <Alert variant="destructive">
              <div className="flex items-start gap-2.5">
                <AlertCircle
                  className="mt-0.5 h-4 w-4 shrink-0 text-destructive"
                  aria-hidden="true"
                />
                <AlertDescription className="mt-0">{error}</AlertDescription>
              </div>
            </Alert>
          )}

          <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
            <div className="min-w-0 flex-1 space-y-1.5">
              <Label htmlFor="material-file-input">Document file</Label>
              <Input
                ref={inputRef}
                id="material-file-input"
                name="file"
                type="file"
                accept=".pdf,.doc,.docx,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
                onChange={handleFileChange}
                disabled={uploading || disabled}
                aria-invalid={Boolean(error)}
              />
            </div>

            <Button
              type="submit"
              loading={uploading}
              disabled={disabled || !selectedFile}
              className="shrink-0"
            >
              {!uploading && <FileUp className="h-4 w-4" aria-hidden="true" />}
              {uploading ? "Uploading..." : "Upload material"}
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
