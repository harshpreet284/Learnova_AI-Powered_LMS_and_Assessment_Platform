import { useCallback, useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  ClipboardList,
  Clock,
  Pencil,
  Plus,
  Send,
  X,
} from "lucide-react";
import QuizForm from "@/components/instructor/QuizForm";
import { EmptyState } from "@/components/shared/EmptyState";
import { ErrorState } from "@/components/shared/ErrorState";
import { LoadingState } from "@/components/shared/LoadingState";
import { PageHeader } from "@/components/shared/PageHeader";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { getCourseById } from "@/services/course.service";
import { getCourseQuestions } from "@/services/question.service";
import {
  createQuiz,
  getCourseQuizzes,
  publishQuiz,
  unpublishQuiz,
  updateQuiz,
} from "@/services/quiz.service";

export default function CourseQuizzesPage() {
  const { courseId } = useParams();

  const [course, setCourse] = useState(null);
  const [quizzes, setQuizzes] = useState([]);
  const [approvedQuestions, setApprovedQuestions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [feedback, setFeedback] = useState(null);

  const [formMode, setFormMode] = useState(null); // "create" | quiz object
  const [saving, setSaving] = useState(false);

  const [confirmAction, setConfirmAction] = useState(null); // { type: "publish"|"unpublish", quiz }
  const [actionPendingId, setActionPendingId] = useState(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    setLoadError("");
    try {
      const [courseRes, quizzesRes, questionsRes] = await Promise.all([
        getCourseById(courseId),
        getCourseQuizzes(courseId),
        getCourseQuestions(courseId, { reviewStatus: "approved" }),
      ]);
      setCourse(courseRes?.data?.course || null);
      setQuizzes(quizzesRes?.data?.quizzes || []);
      setApprovedQuestions(questionsRes?.data?.questions || []);
    } catch (err) {
      setLoadError(
        err?.message || "Unable to load quizzes for this course."
      );
    } finally {
      setLoading(false);
    }
  }, [courseId]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const refreshQuizzes = useCallback(async () => {
    const [quizzesRes, questionsRes] = await Promise.all([
      getCourseQuizzes(courseId),
      getCourseQuestions(courseId, { reviewStatus: "approved" }),
    ]);
    setQuizzes(quizzesRes?.data?.quizzes || []);
    setApprovedQuestions(questionsRes?.data?.questions || []);
  }, [courseId]);

  const handleSaveQuiz = async (payload) => {
    setSaving(true);
    setFeedback(null);
    try {
      if (formMode === "create") {
        await createQuiz(courseId, payload);
        setFeedback({
          variant: "success",
          message: `Draft quiz "${payload.title}" created successfully.`,
        });
      } else if (formMode?.id) {
        await updateQuiz(formMode.id, payload);
        setFeedback({
          variant: "success",
          message: `Quiz "${payload.title}" updated successfully.`,
        });
      }
      setFormMode(null);
      await refreshQuizzes();
    } finally {
      setSaving(false);
    }
  };

  const handleConfirmAction = async () => {
    if (!confirmAction) return;
    const { type, quiz } = confirmAction;
    setActionPendingId(quiz.id);
    setFeedback(null);

    try {
      if (type === "publish") {
        await publishQuiz(quiz.id);
        setFeedback({
          variant: "success",
          message: `Quiz "${quiz.title}" published. A snapshot of its approved questions is now locked.`,
        });
      } else {
        await unpublishQuiz(quiz.id);
        setFeedback({
          variant: "success",
          message: `Quiz "${quiz.title}" unpublished. Existing student attempts remain recoverable.`,
        });
      }
      setConfirmAction(null);
      await refreshQuizzes();
    } catch (err) {
      setConfirmAction(null);
      setFeedback({
        variant: "destructive",
        message:
          err?.message ||
          `Unable to ${type} this quiz. Please review the selected questions and try again.`,
      });
    } finally {
      setActionPendingId(null);
    }
  };

  if (loading) {
    return <LoadingState message="Loading course quizzes..." />;
  }

  if (loadError) {
    return (
      <div className="space-y-4">
        <Button asChild variant="ghost" size="sm" className="-ml-2">
          <Link to={`/instructor/courses/${courseId}`}>
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Back to Course
          </Link>
        </Button>
        <ErrorState
          title="Could not load quizzes"
          description={loadError}
          onRetry={loadData}
        />
      </div>
    );
  }

  const approvedIdSet = new Set(approvedQuestions.map((q) => q.id));

  return (
    <div className="space-y-6">
      <div className="space-y-3">
        <Button asChild variant="ghost" size="sm" className="-ml-2">
          <Link to={`/instructor/courses/${courseId}`}>
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Back to {course?.title || "Course"}
          </Link>
        </Button>

        <PageHeader
          title="Quizzes"
          description={`Create, edit, publish, and manage assessments for ${course?.title || "this course"}.`}
          actions={
            <div className="flex flex-wrap gap-2">
              <Button asChild variant="outline" size="sm">
                <Link to={`/instructor/courses/${courseId}/questions`}>
                  Question Bank
                </Link>
              </Button>
              {!formMode && (
                <Button size="sm" onClick={() => setFormMode("create")}>
                  <Plus className="h-4 w-4" aria-hidden="true" />
                  Create Quiz
                </Button>
              )}
            </div>
          }
        />
      </div>

      {feedback && (
        <Alert variant={feedback.variant}>
          {feedback.variant === "success" ? (
            <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
          ) : (
            <AlertCircle className="h-4 w-4" aria-hidden="true" />
          )}
          <AlertDescription className="flex items-center justify-between gap-2">
            <span>{feedback.message}</span>
            <button
              type="button"
              onClick={() => setFeedback(null)}
              aria-label="Dismiss notification"
              className="shrink-0 opacity-70 hover:opacity-100"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </AlertDescription>
        </Alert>
      )}

      {confirmAction && (
        <Card className="border-primary/40 bg-primary-subtle/30">
          <CardHeader className="pb-2">
            <CardTitle className="text-base">
              {confirmAction.type === "publish"
                ? `Publish "${confirmAction.quiz.title}"?`
                : `Unpublish "${confirmAction.quiz.title}"?`}
            </CardTitle>
          </CardHeader>
          <CardContent className="text-sm text-muted-foreground">
            {confirmAction.type === "publish" ? (
              <p>
                Publishing snapshots the{" "}
                <span className="font-semibold text-foreground">
                  {confirmAction.quiz.questionIds.length}
                </span>{" "}
                selected approved question(s) so later edits cannot alter this
                assessment. Enrolled students will be able to start attempts.
              </p>
            ) : (
              <p>
                Unpublishing returns this quiz to draft status and blocks new
                attempts. Existing in-progress attempts remain recoverable and
                submit-able until their original deadline.
              </p>
            )}
          </CardContent>
          <CardFooter className="flex flex-wrap justify-end gap-2 pt-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setConfirmAction(null)}
              disabled={actionPendingId !== null}
            >
              Cancel
            </Button>
            <Button
              variant={
                confirmAction.type === "unpublish" ? "destructive" : "default"
              }
              size="sm"
              onClick={handleConfirmAction}
              loading={actionPendingId === confirmAction.quiz.id}
              disabled={actionPendingId !== null}
            >
              {confirmAction.type === "publish"
                ? "Confirm & Publish"
                : "Confirm & Unpublish"}
            </Button>
          </CardFooter>
        </Card>
      )}

      {formMode && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">
              {formMode === "create" ? "Create Draft Quiz" : `Edit "${formMode.title}"`}
            </CardTitle>
            <CardDescription>
              Select approved questions from this course. Quizzes always start
              as drafts until explicitly published.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <QuizForm
              initialQuiz={formMode === "create" ? null : formMode}
              approvedQuestions={approvedQuestions}
              submitting={saving}
              onSubmit={handleSaveQuiz}
              onCancel={() => setFormMode(null)}
            />
          </CardContent>
        </Card>
      )}

      {quizzes.length === 0 && !formMode ? (
        <EmptyState
          icon={ClipboardList}
          title="No quizzes yet"
          description="Create a draft quiz using approved questions from this course."
          action={
            <Button onClick={() => setFormMode("create")}>
              <Plus className="h-4 w-4" aria-hidden="true" />
              Create Quiz
            </Button>
          }
        />
      ) : (
        <div className="grid gap-4">
          {quizzes.map((quiz) => {
            const isDraft = quiz.status === "draft";
            const questionCount = quiz.questionIds?.length || 0;
            const eligibleCount = (quiz.questionIds || []).filter((id) =>
              approvedIdSet.has(id)
            ).length;
            const canPublish = isDraft && questionCount > 0 && eligibleCount === questionCount;
            const isBusy = actionPendingId === quiz.id;

            return (
              <Card key={quiz.id}>
                <CardHeader className="space-y-2">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0 space-y-1">
                      <CardTitle className="text-base">{quiz.title}</CardTitle>
                      <CardDescription className="flex flex-wrap items-center gap-3 text-xs">
                        <span className="inline-flex items-center gap-1">
                          <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                          {quiz.durationMinutes} min
                        </span>
                        <span>
                          {questionCount}{" "}
                          {questionCount === 1 ? "question" : "questions"}
                        </span>
                        {quiz.snapshotVersion > 0 && (
                          <Badge variant="outline" className="text-[11px]">
                            Snapshot v{quiz.snapshotVersion}
                          </Badge>
                        )}
                      </CardDescription>
                    </div>
                    <StatusBadge status={quiz.status} />
                  </div>
                </CardHeader>

                <CardContent className="space-y-2">
                  <p className="text-sm text-muted-foreground">
                    {quiz.instructions || "No instructions provided."}
                  </p>
                  {isDraft && !canPublish && (
                    <p className="text-xs text-amber-700">
                      {questionCount === 0
                        ? "Add at least one approved question before publishing."
                        : "One or more selected questions are no longer approved. Edit this draft to update the selection."}
                    </p>
                  )}
                </CardContent>

                <CardFooter className="flex flex-wrap items-center justify-end gap-2 border-t border-border pt-4">
                  {isDraft ? (
                    <>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setFormMode(quiz)}
                        disabled={isBusy}
                      >
                        <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                        Edit
                      </Button>
                      <Button
                        size="sm"
                        onClick={() =>
                          setConfirmAction({ type: "publish", quiz })
                        }
                        disabled={!canPublish || isBusy}
                      >
                        <Send className="h-3.5 w-3.5" aria-hidden="true" />
                        Publish
                      </Button>
                    </>
                  ) : (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() =>
                        setConfirmAction({ type: "unpublish", quiz })
                      }
                      disabled={isBusy}
                    >
                      Unpublish
                    </Button>
                  )}
                </CardFooter>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
