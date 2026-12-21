import { useCallback, useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Clock,
  Play,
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
import { getStudentQuizResult } from "@/services/student.service";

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

function formatDuration(seconds) {
  if (typeof seconds !== "number" || !Number.isFinite(seconds) || seconds < 0) {
    return "—";
  }
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  if (mins === 0) return `${secs}s`;
  return `${mins}m ${String(secs).padStart(2, "0")}s`;
}

export default function QuizResultPage() {
  const { quizId } = useParams();
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const loadResult = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await getStudentQuizResult(quizId);
      setResult(res?.data?.result || null);
    } catch (err) {
      setError({
        status: err?.status,
        message: err?.message || "Unable to load your quiz result.",
      });
    } finally {
      setLoading(false);
    }
  }, [quizId]);

  useEffect(() => {
    loadResult();
  }, [loadResult]);

  if (loading) {
    return (
      <div className="mx-auto max-w-3xl space-y-6">
        <Skeleton className="h-4 w-32" />
        <Skeleton className="h-9 w-1/2" />
        <Skeleton className="h-56 w-full" />
      </div>
    );
  }

  if (error?.status === 409) {
    return (
      <div className="mx-auto max-w-2xl space-y-6">
        <EmptyState
          icon={Play}
          title="Attempt still in progress"
          description="Submit your active attempt before viewing your quiz result."
          action={
            <Button asChild>
              <Link to={`/student/quizzes/${quizId}/attempt`}>
                Return to Quiz
              </Link>
            </Button>
          }
        />
      </div>
    );
  }

  if (error || !result) {
    return (
      <div className="mx-auto max-w-3xl space-y-6">
        <Button asChild variant="ghost" size="sm" className="-ml-2">
          <Link to="/student">
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Back to My Learning
          </Link>
        </Button>
        <ErrorState
          title="Result unavailable"
          description={
            error?.message || "No quiz result was found for this assessment."
          }
          onRetry={loadResult}
        />
      </div>
    );
  }

  const isExpired = result.status === "expired";
  const hasValidPercentage =
    !isExpired &&
    typeof result.percentage === "number" &&
    Number.isFinite(result.percentage);

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <Button asChild variant="ghost" size="sm" className="-ml-2">
        <Link to="/student">
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Back to My Learning
        </Link>
      </Button>

      <PageHeader
        title={result.quizTitle || "Quiz Result"}
        description={
          isExpired
            ? "Your attempt window closed before submission."
            : "Your submission has been recorded and graded by the server."
        }
      />

      {isExpired ? (
        <Alert variant="warning">
          <AlertCircle className="h-4 w-4" aria-hidden="true" />
          <AlertTitle>Attempt expired</AlertTitle>
          <AlertDescription>
            No score was recorded because the deadline passed before your
            attempt was submitted.
          </AlertDescription>
        </Alert>
      ) : (
        <Alert variant="success">
          <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
          <AlertTitle>Quiz submitted successfully</AlertTitle>
          <AlertDescription>
            Submitted on {formatDateTime(result.submittedAt)}. Only one attempt
            is permitted per quiz.
          </AlertDescription>
        </Alert>
      )}

      <Card>
        <CardHeader className="space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <CardTitle className="text-base">Result Summary</CardTitle>
            <StatusBadge status={result.status} />
          </div>
          <CardDescription>
            Server-verified assessment outcome. Correct answers and explanations
            are not shown here.
          </CardDescription>
        </CardHeader>

        <CardContent className="space-y-6">
          <div className="grid gap-4 sm:grid-cols-3">
            <div className="rounded-lg border border-border bg-surface-subtle p-4">
              <p className="text-xs font-medium text-muted-foreground">Score</p>
              <p className="mt-1 text-2xl font-semibold text-foreground">
                {isExpired
                  ? "—"
                  : `${result.score ?? 0} / ${result.totalQuestions}`}
              </p>
            </div>
            <div className="rounded-lg border border-border bg-surface-subtle p-4">
              <p className="text-xs font-medium text-muted-foreground">
                Percentage
              </p>
              <p className="mt-1 text-2xl font-semibold text-primary">
                {hasValidPercentage ? `${result.percentage}%` : "—"}
              </p>
            </div>
            <div className="rounded-lg border border-border bg-surface-subtle p-4">
              <p className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
                <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                Time Used
              </p>
              <p className="mt-1 text-2xl font-semibold text-foreground">
                {isExpired ? "—" : formatDuration(result.durationSeconds)}
              </p>
            </div>
          </div>

          <dl className="grid gap-3 border-t border-border pt-4 text-sm sm:grid-cols-2">
            <div>
              <dt className="text-xs font-medium text-muted-foreground">
                Started
              </dt>
              <dd className="mt-0.5 text-foreground">
                {formatDateTime(result.startedAt)}
              </dd>
            </div>
            <div>
              <dt className="text-xs font-medium text-muted-foreground">
                Submitted
              </dt>
              <dd className="mt-0.5 text-foreground">
                {isExpired ? "Not submitted" : formatDateTime(result.submittedAt)}
              </dd>
            </div>
          </dl>
        </CardContent>

        <CardFooter className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4">
          <Button asChild variant="outline">
            <Link to="/student">Back to My Learning</Link>
          </Button>
          <Button asChild>
            <Link to="/student/courses">Browse Courses</Link>
          </Button>
        </CardFooter>
      </Card>
    </div>
  );
}
