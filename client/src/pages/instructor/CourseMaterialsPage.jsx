import { useCallback, useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import {
  AlertCircle,
  ArrowLeft,
  BarChart3,
  CheckCircle2,
  ClipboardList,
  FileText,
  Sparkles,
  X,
} from "lucide-react";
import MaterialList from "@/components/instructor/MaterialList";
import MaterialUploadForm from "@/components/instructor/MaterialUploadForm";
import QuestionGenerationForm from "@/components/instructor/QuestionGenerationForm";
import { EmptyState } from "@/components/shared/EmptyState";
import { ErrorState } from "@/components/shared/ErrorState";
import { LoadingState } from "@/components/shared/LoadingState";
import { PageHeader } from "@/components/shared/PageHeader";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { getCourseById } from "@/services/course.service";
import {
  deleteMaterial,
  downloadMaterial,
  getCourseMaterials,
  uploadCourseMaterial,
} from "@/services/material.service";

function getSafeErrorMessage(err, fallback) {
  if (!err?.status) {
    return "Unable to reach the server. Please check your connection and try again.";
  }
  if (err.status === 401) {
    return "Your session has expired. Please sign in again.";
  }
  if (err.status === 403) {
    return "You do not have permission to manage materials for this course.";
  }
  if (err.status === 404) {
    return "The requested course or material could not be found.";
  }
  return err.message || fallback;
}

export default function CourseMaterialsPage() {
  const { courseId } = useParams();
  const [course, setCourse] = useState(null);
  const [materials, setMaterials] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [feedback, setFeedback] = useState(null);
  const [downloadingId, setDownloadingId] = useState(null);
  const [deletingId, setDeletingId] = useState(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    setLoadError("");
    try {
      const [courseRes, materialsRes] = await Promise.all([
        getCourseById(courseId),
        getCourseMaterials(courseId),
      ]);
      setCourse(courseRes.data?.course || null);
      setMaterials(materialsRes.data?.materials || []);
    } catch (err) {
      setLoadError(
        getSafeErrorMessage(err, "Unable to load course materials.")
      );
    } finally {
      setLoading(false);
    }
  }, [courseId]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const refreshMaterials = useCallback(async () => {
    const materialsRes = await getCourseMaterials(courseId);
    setMaterials(materialsRes.data?.materials || []);
  }, [courseId]);

  const handleUpload = async (file) => {
    setFeedback(null);
    const response = await uploadCourseMaterial(courseId, file);
    const uploaded = response.data?.material;
    await refreshMaterials();

    if (uploaded?.extractionStatus === "processed") {
      setFeedback({
        variant: "success",
        message: `"${uploaded.originalFilename}" uploaded and text extracted successfully.`,
      });
    } else if (uploaded?.extractionStatus === "failed") {
      setFeedback({
        variant: "warning",
        message: `"${uploaded.originalFilename}" was uploaded, but text extraction failed: ${uploaded.extractionError || "Please check the file format."}`,
      });
    } else {
      setFeedback({
        variant: "success",
        message: response.message || "Material uploaded successfully.",
      });
    }
  };

  const handleDownload = async (material) => {
    if (downloadingId) return;
    setFeedback(null);
    setDownloadingId(material.id);
    try {
      await downloadMaterial(material.id, material.originalFilename);
    } catch (err) {
      setFeedback({
        variant: "destructive",
        message: getSafeErrorMessage(err, "Unable to download this material."),
      });
    } finally {
      setDownloadingId(null);
    }
  };

  const handleDelete = async (material) => {
    if (deletingId) return;
    setFeedback(null);
    setDeletingId(material.id);
    try {
      await deleteMaterial(material.id);
      await refreshMaterials();
      setFeedback({
        variant: "success",
        message: `"${material.originalFilename}" was deleted.`,
      });
    } catch (err) {
      setFeedback({
        variant: "destructive",
        message: getSafeErrorMessage(err, "Unable to delete this material."),
      });
    } finally {
      setDeletingId(null);
    }
  };

  if (loading) {
    return (
      <LoadingState
        variant="list"
        count={3}
        message="Loading course materials..."
      />
    );
  }

  if (loadError) {
    return (
      <div className="space-y-4">
        <Link
          to="/instructor/courses"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Back to Courses
        </Link>
        <ErrorState
          title="Could not load course materials"
          description={loadError}
          onRetry={loadData}
        />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="space-y-3">
        <Link
          to="/instructor/courses"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Back to Courses
        </Link>

        <PageHeader
          title={course?.title || "Course materials"}
          description={course?.description}
          actions={
            <div className="flex flex-wrap items-center gap-2">
              {course && (
                <StatusBadge
                  status={course.published ? "published" : "draft"}
                />
              )}
              <Link
                to={`/instructor/courses/${courseId}/questions`}
                className="inline-flex h-9 items-center justify-center gap-1.5 rounded-lg border border-border-strong bg-surface px-3 text-xs font-medium text-foreground transition-colors hover:bg-surface-subtle focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
              >
                <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                Review Questions
              </Link>
              <Link
                to={`/instructor/courses/${courseId}/quizzes`}
                className="inline-flex h-9 items-center justify-center gap-1.5 rounded-lg border border-border-strong bg-surface px-3 text-xs font-medium text-foreground transition-colors hover:bg-surface-subtle focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
              >
                <ClipboardList className="h-3.5 w-3.5" aria-hidden="true" />
                Manage Quizzes
              </Link>
              <Link
                to={`/instructor/courses/${courseId}/results`}
                className="inline-flex h-9 items-center justify-center gap-1.5 rounded-lg border border-border-strong bg-surface px-3 text-xs font-medium text-foreground transition-colors hover:bg-surface-subtle focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
              >
                <BarChart3 className="h-3.5 w-3.5" aria-hidden="true" />
                Results
              </Link>
            </div>
          }
        />
      </div>

      {feedback && (
        <Alert variant={feedback.variant}>
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-start gap-2.5">
              {feedback.variant === "success" ? (
                <CheckCircle2
                  className="mt-0.5 h-4 w-4 shrink-0 text-success"
                  aria-hidden="true"
                />
              ) : (
                <AlertCircle
                  className="mt-0.5 h-4 w-4 shrink-0"
                  aria-hidden="true"
                />
              )}
              <AlertDescription className="mt-0">
                {feedback.message}
              </AlertDescription>
            </div>
            <button
              type="button"
              onClick={() => setFeedback(null)}
              aria-label="Dismiss message"
              className="rounded-md p-0.5 opacity-70 transition hover:opacity-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </Alert>
      )}

      <MaterialUploadForm onUpload={handleUpload} />

      <QuestionGenerationForm courseId={courseId} materials={materials} />

      <section aria-labelledby="uploaded-materials-heading" className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h2
            id="uploaded-materials-heading"
            className="text-lg font-semibold leading-6 tracking-tight text-foreground"
          >
            Study materials
          </h2>
          <span className="text-xs tabular-nums text-muted-foreground">
            {materials.length} {materials.length === 1 ? "file" : "files"}
          </span>
        </div>

        {materials.length === 0 ? (
          <EmptyState
            icon={FileText}
            title="No materials uploaded yet"
            description="Upload a readable PDF or DOCX document above to store it privately and prepare text for future AI question generation."
          />
        ) : (
          <MaterialList
            materials={materials}
            downloadingId={downloadingId}
            deletingId={deletingId}
            onDownload={handleDownload}
            onDelete={handleDelete}
          />
        )}
      </section>
    </div>
  );
}
