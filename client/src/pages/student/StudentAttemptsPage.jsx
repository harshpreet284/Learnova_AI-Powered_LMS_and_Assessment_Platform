import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  BarChart3,
  BookOpen,
  ClipboardCheck,
  Clock,
  Compass,
  Play,
} from "lucide-react";
import { EmptyState } from "@/components/shared/EmptyState";
import { ErrorState } from "@/components/shared/ErrorState";
import { LoadingState } from "@/components/shared/LoadingState";
import { PageHeader } from "@/components/shared/PageHeader";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { getStudentAttempts } from "@/services/student.service";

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

function formatStatusLabel(status) {
  if (status === "in_progress") return "In Progress";
  if (status === "submitted") return "Submitted";
  if (status === "expired") return "Expired";
  return undefined;
}

export default function StudentAttemptsPage() {
  const [attempts, setAttempts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadAttempts = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await getStudentAttempts();
      setAttempts(res?.data?.attempts || []);
    } catch (err) {
      setError(err?.message || "Unable to load your quiz attempts.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAttempts();
  }, [loadAttempts]);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Attempts"
        description="Track your in-progress quiz sessions, submitted attempts, and server-calculated scores."
        actions={
          <Button asChild variant="outline" size="sm">
            <Link to="/student">
              <BookOpen className="h-4 w-4" aria-hidden="true" />
              My Learning
            </Link>
          </Button>
        }
      />

      {loading ? (
        <LoadingState message="Loading your quiz attempts..." />
      ) : error ? (
        <ErrorState
          title="Could not load attempts"
          description={error}
          onRetry={loadAttempts}
        />
      ) : attempts.length === 0 ? (
        <EmptyState
          icon={ClipboardCheck}
          title="No quiz attempts yet"
          description="Enroll in a course and start a quiz to see your attempt history and scores here."
          action={
            <Button asChild>
              <Link to="/student/courses">
                <Compass className="h-4 w-4" aria-hidden="true" />
                Browse Courses
              </Link>
            </Button>
          }
        />
      ) : (
        <div className="grid gap-4">
          {attempts.map((attempt) => {
            const isInProgress = attempt.status === "in_progress";
            const isSubmitted = attempt.status === "submitted";
            const isExpired = attempt.status === "expired";
            const hasValidPercentage =
              isSubmitted &&
              typeof attempt.percentage === "number" &&
              Number.isFinite(attempt.percentage);

            return (
              <Card key={attempt.attemptId}>
                <CardHeader className="space-y-2 pb-3">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0 space-y-1">
                      <CardTitle className="text-base leading-snug">
                        {attempt.quizTitle}
                      </CardTitle>
                      <CardDescription className="text-xs">
                        {attempt.courseTitle}
                      </CardDescription>
                    </div>
                    <StatusBadge
                      status={attempt.status}
                      label={formatStatusLabel(attempt.status)}
                    />
                  </div>
                </CardHeader>

                <CardContent className="pb-4">
                  <dl className="grid gap-3 text-sm sm:grid-cols-2 lg:grid-cols-4">
                    <div>
                      <dt className="text-xs font-medium text-muted-foreground">
                        Started
                      </dt>
                      <dd className="mt-0.5 text-foreground">
                        {formatDateTime(attempt.startedAt)}
                      </dd>
                    </div>

                    <div>
                      <dt className="text-xs font-medium text-muted-foreground">
                        {isSubmitted ? "Submitted" : "Deadline"}
                      </dt>
                      <dd className="mt-0.5 text-foreground">
                        {isSubmitted
                          ? formatDateTime(attempt.submittedAt)
                          : formatDateTime(attempt.expiresAt)}
                      </dd>
                    </div>

                    <div>
                      <dt className="text-xs font-medium text-muted-foreground">
                        Score
                      </dt>
                      <dd className="mt-0.5 font-medium tabular-nums text-foreground">
                        {isSubmitted
                          ? `${attempt.score ?? 0} / ${attempt.totalQuestions}`
                          : "—"}
                      </dd>
                    </div>

                    <div>
                      <dt className="text-xs font-medium text-muted-foreground">
                        Percentage
                      </dt>
                      <dd className="mt-0.5 font-semibold tabular-nums text-primary">
                        {hasValidPercentage ? `${attempt.percentage}%` : "—"}
                      </dd>
                    </div>
                  </dl>
                </CardContent>

                <CardFooter className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-3">
                  <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
                    <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                    {isInProgress
                      ? "Active session — timer managed by server"
                      : isSubmitted
                        ? `${attempt.totalQuestions} ${attempt.totalQuestions === 1 ? "question" : "questions"} graded`
                        : "Attempt expired before submission"}
                  </p>

                  {isInProgress ? (
                    <Button asChild size="sm">
                      <Link to={`/student/quizzes/${attempt.quizId}/attempt`}>
                        <Play className="h-3.5 w-3.5" aria-hidden="true" />
                        Resume Quiz
                      </Link>
                    </Button>
                  ) : isSubmitted ? (
                    <Button asChild size="sm" variant="outline">
                      <Link to={`/student/quizzes/${attempt.quizId}/result`}>
                        <BarChart3 className="h-3.5 w-3.5" aria-hidden="true" />
                        View Results
                      </Link>
                    </Button>
                  ) : (
                    isExpired && (
                      <Button asChild size="sm" variant="outline">
                        <Link to={`/student/quizzes/${attempt.quizId}/result`}>
                          View Status
                          <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                        </Link>
                      </Button>
                    )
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
