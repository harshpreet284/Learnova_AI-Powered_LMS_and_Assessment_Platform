import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Sparkles,
  X,
} from "lucide-react";
import QuestionCard from "@/components/instructor/QuestionCard";
import QuestionEditorForm from "@/components/instructor/QuestionEditorForm";
import { EmptyState } from "@/components/shared/EmptyState";
import { ErrorState } from "@/components/shared/ErrorState";
import { LoadingState } from "@/components/shared/LoadingState";
import { PageHeader } from "@/components/shared/PageHeader";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Label } from "@/components/ui/label";
import { getCourseById } from "@/services/course.service";
import { getCourseMaterials } from "@/services/material.service";
import {
  approveQuestion,
  getCourseQuestions,
  rejectQuestion,
  updateQuestion,
} from "@/services/question.service";

function getSafeErrorMessage(err, fallback) {
  if (!err?.status) {
    return "Unable to reach the server. Please check your connection and try again.";
  }
  if (err.status === 401) {
    return "Your session has expired. Please sign in again.";
  }
  if (err.status === 403) {
    return "You do not have permission to review questions for this course.";
  }
  if (err.status === 404) {
    return "The requested course or question could not be found.";
  }
  if (err.status === 409) {
    return err.message || "This status change is no longer valid. Refresh and try again.";
  }
  return err.message || fallback;
}

export default function CourseQuestionsPage() {
  const { courseId } = useParams();
  const [course, setCourse] = useState(null);
  const [materials, setMaterials] = useState([]);
  const [questions, setQuestions] = useState([]);
  const [reviewStatusFilter, setReviewStatusFilter] = useState("all");
  const [materialFilter, setMaterialFilter] = useState("all");
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [feedback, setFeedback] = useState(null);
  const [editingId, setEditingId] = useState(null);
  const [actionPendingId, setActionPendingId] = useState(null);

  const materialNameMap = useMemo(() => {
    const map = {};
    for (const mat of materials) {
      map[mat.id] = mat.originalFilename;
    }
    return map;
  }, [materials]);

  const loadQuestions = useCallback(
    async (statusFilter, matFilter) => {
      const response = await getCourseQuestions(courseId, {
        reviewStatus: statusFilter,
        materialId: matFilter,
      });
      setQuestions(response.data?.questions || []);
    },
    [courseId]
  );

  const loadInitialData = useCallback(async () => {
    setLoading(true);
    setLoadError("");
    try {
      const [courseRes, materialsRes, questionsRes] = await Promise.all([
        getCourseById(courseId),
        getCourseMaterials(courseId),
        getCourseQuestions(courseId, {
          reviewStatus: reviewStatusFilter,
          materialId: materialFilter,
        }),
      ]);
      setCourse(courseRes.data?.course || null);
      setMaterials(materialsRes.data?.materials || []);
      setQuestions(questionsRes.data?.questions || []);
    } catch (err) {
      setLoadError(
        getSafeErrorMessage(err, "Unable to load questions for this course.")
      );
    } finally {
      setLoading(false);
    }
  }, [courseId, reviewStatusFilter, materialFilter]);

  useEffect(() => {
    loadInitialData();
  }, [loadInitialData]);

  const handleSaveEdit = async (question, payload) => {
    setFeedback(null);
    const response = await updateQuestion(courseId, question.id, payload);
    const updated = response.data?.question;
    setEditingId(null);
    if (updated) {
      await loadQuestions(reviewStatusFilter, materialFilter);
    }
    setFeedback({
      variant: "success",
      message: response.message || "Question updated successfully.",
    });
  };

  const handleApprove = async (question) => {
    if (actionPendingId) return;
    setFeedback(null);
    setActionPendingId(question.id);
    try {
      const response = await approveQuestion(courseId, question.id);
      await loadQuestions(reviewStatusFilter, materialFilter);
      setFeedback({
        variant: "success",
        message: response.message || "Question approved.",
      });
    } catch (err) {
      setFeedback({
        variant: "destructive",
        message: getSafeErrorMessage(err, "Unable to approve question."),
      });
    } finally {
      setActionPendingId(null);
    }
  };

  const handleReject = async (question) => {
    if (actionPendingId) return;
    setFeedback(null);
    setActionPendingId(question.id);
    try {
      const response = await rejectQuestion(courseId, question.id);
      await loadQuestions(reviewStatusFilter, materialFilter);
      setFeedback({
        variant: "success",
        message: response.message || "Question rejected.",
      });
    } catch (err) {
      setFeedback({
        variant: "destructive",
        message: getSafeErrorMessage(err, "Unable to reject question."),
      });
    } finally {
      setActionPendingId(null);
    }
  };

  if (loading) {
    return (
      <LoadingState
        variant="list"
        count={3}
        message="Loading course questions..."
      />
    );
  }

  if (loadError) {
    return (
      <div className="space-y-4">
        <Link
          to={`/instructor/courses/${courseId}`}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Back to Course Materials
        </Link>
        <ErrorState
          title="Could not load questions"
          description={loadError}
          onRetry={loadInitialData}
        />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="space-y-3">
        <Link
          to={`/instructor/courses/${courseId}`}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Back to {course?.title || "Course Materials"}
        </Link>

        <PageHeader
          title="Question Review"
          description={`Review, edit, approve, or reject questions for ${course?.title || "this course"}. Only approved questions can later be published in quizzes.`}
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
                  className="mt-0.5 h-4 w-4 shrink-0 text-destructive"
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

      {/* Filter bar */}
      <div className="flex flex-col gap-4 rounded-xl border border-border bg-surface p-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="grid flex-1 gap-3 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="filter-review-status">Review status</Label>
            <select
              id="filter-review-status"
              value={reviewStatusFilter}
              onChange={(e) => setReviewStatusFilter(e.target.value)}
              className="flex h-10 w-full rounded-lg border border-input bg-surface px-3 py-2 text-sm text-foreground focus-visible:border-ring focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/20"
            >
              <option value="all">All statuses</option>
              <option value="draft">Draft</option>
              <option value="approved">Approved</option>
              <option value="rejected">Rejected</option>
            </select>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="filter-material">Source material</Label>
            <select
              id="filter-material"
              value={materialFilter}
              onChange={(e) => setMaterialFilter(e.target.value)}
              className="flex h-10 w-full rounded-lg border border-input bg-surface px-3 py-2 text-sm text-foreground focus-visible:border-ring focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/20"
            >
              <option value="all">All materials</option>
              {materials.map((mat) => (
                <option key={mat.id} value={mat.id}>
                  {mat.originalFilename}
                </option>
              ))}
            </select>
          </div>
        </div>

        <p className="shrink-0 text-xs tabular-nums text-muted-foreground">
          {questions.length} {questions.length === 1 ? "question" : "questions"}
        </p>
      </div>

      {questions.length === 0 ? (
        <EmptyState
          icon={Sparkles}
          title="No questions match your filters"
          description={
            reviewStatusFilter !== "all" || materialFilter !== "all"
              ? "Try changing the status or source material filter to view other questions."
              : "Questions generated from your extracted course materials will appear here for review."
          }
        />
      ) : (
        <div className="space-y-4">
          {questions.map((question) =>
            editingId === question.id ? (
              <QuestionEditorForm
                key={question.id}
                question={question}
                onSave={(payload) => handleSaveEdit(question, payload)}
                onCancel={() => setEditingId(null)}
              />
            ) : (
              <QuestionCard
                key={question.id}
                question={question}
                materialName={materialNameMap[question.materialId]}
                actionPendingId={actionPendingId}
                onEdit={(q) => {
                  setFeedback(null);
                  setEditingId(q.id);
                }}
                onApprove={handleApprove}
                onReject={handleReject}
              />
            )
          )}
        </div>
      )}
    </div>
  );
}
