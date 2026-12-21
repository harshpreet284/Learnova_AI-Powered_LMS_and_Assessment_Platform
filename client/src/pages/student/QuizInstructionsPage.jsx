import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  ClipboardList,
  Clock,
  Lock,
  Play,
  ShieldAlert,
} from "lucide-react";
import { EmptyState } from "@/components/shared/EmptyState";
import { ErrorState } from "@/components/shared/ErrorState";
import { PageHeader } from "@/components/shared/PageHeader";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import {
  getStudentQuizAttempt,
  getStudentQuizDetail,
  startOrResumeQuizAttempt,
} from "@/services/student.service";

function formatDateTime(value) {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export default function QuizInstructionsPage() {
  const { quizId } = useParams();
  const navigate = useNavigate();

  const [quiz, setQuiz] = useState(null);
  const [attempt, setAttempt] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [starting, setStarting] = useState(false);
  const [startError, setStartError] = useState("");

  const loadQuiz = useCallback(async () => {
    setLoading(true);
    setError(null);
    setStartError("");

    try {
      const [quizResult, attemptResult] = await Promise.allSettled([
        getStudentQuizDetail(quizId),
        getStudentQuizAttempt(quizId),
      ]);

      if (quizResult.status === "fulfilled") {
        setQuiz(quizResult.value?.data?.quiz || null);
      } else {
        setError({
          status: quizResult.reason?.status,
          message:
            quizResult.reason?.message ||
            "Unable to load quiz instructions.",
        });
      }

      if (attemptResult.status === "fulfilled") {
        setAttempt(attemptResult.value?.data?.attempt || null);
      } else if (attemptResult.reason?.status === 404) {
        setAttempt(null);
      }
    } finally {
      setLoading(false);
    }
  }, [quizId]);

  useEffect(() => {
    loadQuiz();
  }, [loadQuiz]);

  const handleStartOrResume = async () => {
    setStarting(true);
    setStartError("");
    try {
      const res = await startOrResumeQuizAttempt(quizId);
      const activeAttempt = res?.data?.attempt;
      setAttempt(activeAttempt || null);
      navigate(`/student/quizzes/${quizId}/attempt`);
    } catch (err) {
      setStartError(
        err?.message || "Could not start the quiz attempt. Please try again."
      );
    } finally {
      setStarting(false);
    }
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-3xl space-y-6">
        <Skeleton className="h-4 w-32" />
        <Skeleton className="h-9 w-2/3" />
        <Skeleton className="h-56 w-full" />
      </div>
    );
  }

  if (error?.status === 403) {
    return (
      <div className="mx-auto max-w-3xl space-y-6">
        <Button asChild variant="ghost" size="sm" className="-ml-2">
          <Link to="/student/courses">
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Back to Courses
          </Link>
        </Button>
        <EmptyState
          icon={Lock}
          title="Enrollment required"
          description="You need an active enrollment in this course to access this quiz."
          action={
            <Button asChild>
              <Link to="/student/courses">Browse &amp; Enroll</Link>
            </Button>
          }
        />
      </div>
    );
  }

  if (error || !quiz) {
    return (
      <div className="mx-auto max-w-3xl space-y-6">
        <Button asChild variant="ghost" size="sm" className="-ml-2">
          <Link to="/student">
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Back to My Learning
          </Link>
        </Button>
        <ErrorState
          title="Could not load quiz"
          description={
            error?.message || "This quiz is unavailable or has been unpublished."
          }
          onRetry={loadQuiz}
        />
      </div>
    );
  }

  const isExpiredByTime =
    attempt?.status === "in_progress" &&
    attempt?.expiresAt &&
    new Date(attempt.expiresAt).getTime() <= Date.now();
  const isSubmitted = attempt?.status === "submitted";
  const isExpired = attempt?.status === "expired" || isExpiredByTime;
  const isInProgress = attempt?.status === "in_progress" && !isExpiredByTime;

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <Button asChild variant="ghost" size="sm" className="-ml-2">
        <Link to={`/student/courses/${quiz.courseId}`}>
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Back to Course
        </Link>
      </Button>

      <PageHeader
        title={quiz.title}
        description="Review the quiz rules carefully before starting your attempt."
      />

      {startError && (
        <Alert variant="destructive">
          <AlertTitle>Unable to start quiz</AlertTitle>
          <AlertDescription>{startError}</AlertDescription>
        </Alert>
      )}

      {isSubmitted && (
        <Alert variant="success">
          <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
          <AlertTitle>Quiz already submitted</AlertTitle>
          <AlertDescription>
            You completed this quiz on {formatDateTime(attempt.submittedAt)}.
            Score: {attempt.score ?? 0}/{attempt.totalQuestions}. Only one
            attempt is allowed per quiz.
          </AlertDescription>
        </Alert>
      )}

      {isExpired && !isSubmitted && (
        <Alert variant="warning">
          <AlertCircle className="h-4 w-4" aria-hidden="true" />
          <AlertTitle>Attempt expired</AlertTitle>
          <AlertDescription>
            Your attempt window ended on {formatDateTime(attempt.expiresAt)}.
            Additional attempts are not permitted.
          </AlertDescription>
        </Alert>
      )}

      <Card>
        <CardHeader className="space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <CardTitle className="text-base">Quiz Overview</CardTitle>
            {attempt && (
              <StatusBadge
                status={isExpired && !isSubmitted ? "expired" : attempt.status}
              />
            )}
          </div>
          <CardDescription>
            One attempt is allowed per student. Your timer is managed by the
            server.
          </CardDescription>
        </CardHeader>

        <CardContent className="space-y-6">
          <div className="grid gap-4 sm:grid-cols-3">
            <div className="rounded-lg border border-border bg-surface-subtle p-3.5">
              <p className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
                <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                Duration
              </p>
              <p className="mt-1 text-lg font-semibold text-foreground">
                {quiz.durationMinutes} min
              </p>
            </div>
            <div className="rounded-lg border border-border bg-surface-subtle p-3.5">
              <p className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
                <ClipboardList className="h-3.5 w-3.5" aria-hidden="true" />
                Questions
              </p>
              <p className="mt-1 text-lg font-semibold text-foreground">
                {quiz.questionCount}
              </p>
            </div>
            <div className="rounded-lg border border-border bg-surface-subtle p-3.5">
              <p className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
                <ShieldAlert className="h-3.5 w-3.5" aria-hidden="true" />
                Attempts
              </p>
              <p className="mt-1 text-lg font-semibold text-foreground">
                1 allowed
              </p>
            </div>
          </div>

          <div className="space-y-2">
            <h2 className="text-sm font-semibold text-foreground">
              Instructions
            </h2>
            <p className="text-sm leading-relaxed text-muted-foreground">
              {quiz.instructions ||
                "Read each question carefully and select the best answer before the timer expires."}
            </p>
          </div>

          <div className="rounded-lg border border-border bg-primary-subtle/50 p-4 text-sm text-foreground">
            <p className="font-medium">Before you begin</p>
            <p className="mt-1 text-muted-foreground">
              The countdown timer begins immediately when the server creates
              your attempt and continues running even if you close or refresh
              this page.
            </p>
          </div>
        </CardContent>

        <CardFooter className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4">
          <Button asChild variant="outline">
            <Link to={`/student/courses/${quiz.courseId}`}>Cancel</Link>
          </Button>

          {isSubmitted || isExpired ? (
            <div className="flex flex-wrap items-center gap-2">
              <Button asChild variant="outline">
                <Link to={`/student/courses/${quiz.courseId}`}>
                  Return to Course
                </Link>
              </Button>
              <Button asChild>
                <Link to={`/student/quizzes/${quizId}/result`}>
                  {isSubmitted ? "View Result" : "View Status"}
                </Link>
              </Button>
            </div>
          ) : (
            <Button
              onClick={handleStartOrResume}
              loading={starting}
              disabled={starting}
            >
              {!starting && <Play className="h-4 w-4" aria-hidden="true" />}
              {starting
                ? "Preparing attempt..."
                : isInProgress
                  ? "Resume Quiz"
                  : "Start Quiz"}
            </Button>
          )}
        </CardFooter>
      </Card>
    </div>
  );
}
