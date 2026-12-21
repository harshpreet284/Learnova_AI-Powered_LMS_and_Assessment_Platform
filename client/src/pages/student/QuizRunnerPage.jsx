import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, Navigate, useParams } from "react-router-dom";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Clock,
} from "lucide-react";
import { ErrorState } from "@/components/shared/ErrorState";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import { getStudentQuizAttempt } from "@/services/student.service";

function formatRemaining(ms) {
  if (ms === null || !Number.isFinite(ms)) return "--:--";
  const totalSeconds = Math.max(0, Math.floor(ms / 1000));
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  const pad = (n) => String(n).padStart(2, "0");
  return hours > 0
    ? `${hours}:${pad(minutes)}:${pad(seconds)}`
    : `${pad(minutes)}:${pad(seconds)}`;
}

export default function QuizRunnerPage() {
  const { quizId } = useParams();

  const [attempt, setAttempt] = useState(null);
  const [quizTitle, setQuizTitle] = useState("");
  const [questions, setQuestions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [notStarted, setNotStarted] = useState(false);
  const [error, setError] = useState("");

  const [currentIndex, setCurrentIndex] = useState(0);
  const [answers, setAnswers] = useState({});
  const [remainingMs, setRemainingMs] = useState(null);

  const loadRunner = useCallback(async () => {
    setLoading(true);
    setError("");
    setNotStarted(false);

    try {
      const attemptRes = await getStudentQuizAttempt(quizId);
      const data = attemptRes?.data || {};
      const loadedAttempt = data.attempt || null;
      setAttempt(loadedAttempt);
      setQuizTitle(data.quizTitle || "");
      setQuestions(Array.isArray(data.questions) ? data.questions : []);

      if (loadedAttempt?.expiresAt) {
        setRemainingMs(
          Math.max(0, new Date(loadedAttempt.expiresAt).getTime() - Date.now())
        );
      }
    } catch (err) {
      if (err?.status === 404) {
        setNotStarted(true);
      } else {
        setError(err?.message || "Unable to load your quiz attempt.");
      }
    } finally {
      setLoading(false);
    }
  }, [quizId]);

  useEffect(() => {
    loadRunner();
  }, [loadRunner]);

  // Recalculate remaining time exclusively from the server-provided expiresAt.
  useEffect(() => {
    if (!attempt?.expiresAt || attempt.status !== "in_progress") {
      return undefined;
    }

    const expiryMs = new Date(attempt.expiresAt).getTime();
    const updateTimer = () => {
      setRemainingMs(Math.max(0, expiryMs - Date.now()));
    };

    updateTimer();
    const intervalId = window.setInterval(updateTimer, 1000);
    return () => window.clearInterval(intervalId);
  }, [attempt?.expiresAt, attempt?.status]);

  const currentQuestion = questions[currentIndex] || null;
  const answeredCount = useMemo(
    () =>
      questions.filter(
        (q) =>
          typeof answers[q.questionId] === "string" &&
          answers[q.questionId].length > 0
      ).length,
    [questions, answers]
  );

  const isExpired =
    attempt?.status === "expired" ||
    (attempt?.status === "in_progress" &&
      remainingMs !== null &&
      remainingMs <= 0);
  const isSubmitted = attempt?.status === "submitted";
  const isLowTime =
    attempt?.status === "in_progress" &&
    !isExpired &&
    remainingMs !== null &&
    remainingMs <= 5 * 60 * 1000;
  const isCriticalTime =
    attempt?.status === "in_progress" &&
    !isExpired &&
    remainingMs !== null &&
    remainingMs <= 60 * 1000;

  if (notStarted) {
    return <Navigate to={`/student/quizzes/${quizId}`} replace />;
  }

  if (loading) {
    return (
      <div className="mx-auto max-w-4xl space-y-6">
        <Skeleton className="h-12 w-full" />
        <Skeleton className="h-72 w-full" />
      </div>
    );
  }

  if (error || !attempt) {
    return (
      <div className="mx-auto max-w-3xl space-y-6">
        <ErrorState
          title="Could not load quiz attempt"
          description={error || "Please return to the quiz instructions page."}
          onRetry={loadRunner}
        />
      </div>
    );
  }

  if (isSubmitted) {
    return (
      <div className="mx-auto max-w-2xl space-y-6">
        <Card>
          <CardHeader className="space-y-2">
            <div className="flex items-center justify-between gap-3">
              <CardTitle className="flex items-center gap-2 text-lg">
                <CheckCircle2
                  className="h-5 w-5 text-emerald-600"
                  aria-hidden="true"
                />
                Attempt Submitted
              </CardTitle>
              <StatusBadge status="submitted" />
            </div>
          </CardHeader>
          <CardContent className="space-y-3 text-sm text-muted-foreground">
            <p>
              Your quiz attempt has been recorded and scored by the server.
            </p>
            <p className="text-base font-semibold text-foreground">
              Score: {attempt.score ?? 0} / {attempt.totalQuestions}
            </p>
          </CardContent>
          <CardFooter className="border-t border-border pt-4">
            <Button asChild variant="outline">
              <Link to={`/student/courses/${attempt.courseId}`}>
                Back to Course
              </Link>
            </Button>
          </CardFooter>
        </Card>
      </div>
    );
  }

  const handleSelectOption = (questionId, option) => {
    if (isExpired) return;
    setAnswers((prev) => ({
      ...prev,
      [questionId]: option,
    }));
  };

  const handleClearOption = (questionId) => {
    if (isExpired) return;
    setAnswers((prev) => {
      const next = { ...prev };
      delete next[questionId];
      return next;
    });
  };

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      {/* Focused header with authoritative countdown */}
      <div className="flex flex-col gap-3 rounded-xl border border-border bg-surface p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0">
          <p className="truncate text-base font-semibold text-foreground">
            {quizTitle || "Active Quiz Attempt"}
          </p>
          <p className="text-xs text-muted-foreground">
            {answeredCount} of {attempt.totalQuestions} answered
          </p>
        </div>

        <div className="flex items-center gap-3">
          <Badge
            variant={
              isExpired || isCriticalTime
                ? "destructive"
                : isLowTime
                  ? "warning"
                  : "secondary"
            }
            className="gap-1.5 px-3 py-1.5 font-mono text-sm"
            aria-live="polite"
          >
            <Clock className="h-4 w-4" aria-hidden="true" />
            {isExpired ? "Expired" : formatRemaining(remainingMs)}
          </Badge>
        </div>
      </div>

      {isExpired && (
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" aria-hidden="true" />
          <AlertTitle>Time has expired</AlertTitle>
          <AlertDescription>
            The server deadline for this attempt has passed. Answers can no
            longer be edited.
          </AlertDescription>
        </Alert>
      )}

      {!isExpired && isLowTime && (
        <Alert variant={isCriticalTime ? "destructive" : "warning"}>
          <Clock className="h-4 w-4" aria-hidden="true" />
          <AlertTitle>
            {isCriticalTime
              ? "Less than 1 minute remaining"
              : "Less than 5 minutes remaining"}
          </AlertTitle>
          <AlertDescription>
            Please review your selected answers before the server deadline.
          </AlertDescription>
        </Alert>
      )}

      {questions.length === 0 ? (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">
              No questions available for this attempt
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-sm text-muted-foreground">
            <p>
              Your attempt is recorded on the server (expires{" "}
              {new Date(attempt.expiresAt).toLocaleString()}), but no question
              snapshot was returned.
            </p>
          </CardContent>
          <CardFooter className="border-t border-border pt-4">
            <Button asChild variant="outline">
              <Link to="/student">Back to My Learning</Link>
            </Button>
          </CardFooter>
        </Card>
      ) : (
        <div className="grid gap-6 lg:grid-cols-[1fr_240px]">
          {/* Active Question Card */}
          <Card className="flex flex-col">
            <CardHeader className="space-y-1 border-b border-border pb-4">
              <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                Question {currentIndex + 1} of {questions.length}
              </p>
              <CardTitle className="text-lg font-medium leading-relaxed text-foreground">
                {currentQuestion?.questionText}
              </CardTitle>
            </CardHeader>

            <CardContent className="flex-1 pt-5">
              {currentQuestion && (
                <fieldset disabled={isExpired} className="space-y-3">
                  <legend className="sr-only">
                    Answer options for question {currentIndex + 1}
                  </legend>
                  {currentQuestion.options.map((option, idx) => {
                    const inputId = `${currentQuestion.questionId}-opt-${idx}`;
                    const selected =
                      answers[currentQuestion.questionId] === option;
                    return (
                      <label
                        key={inputId}
                        htmlFor={inputId}
                        className={cn(
                          "flex cursor-pointer items-start gap-3 rounded-lg border p-3.5 text-sm transition-colors",
                          selected
                            ? "border-primary bg-primary-subtle/60 text-foreground"
                            : "border-border bg-surface text-foreground hover:bg-surface-subtle",
                          isExpired && "cursor-not-allowed opacity-70"
                        )}
                      >
                        <input
                          id={inputId}
                          type="radio"
                          name={currentQuestion.questionId}
                          value={option}
                          checked={selected}
                          onChange={() =>
                            handleSelectOption(
                              currentQuestion.questionId,
                              option
                            )
                          }
                          className="mt-0.5 h-4 w-4 accent-primary"
                        />
                        <span className="leading-relaxed">{option}</span>
                      </label>
                    );
                  })}
                </fieldset>
              )}

              {currentQuestion &&
                answers[currentQuestion.questionId] &&
                !isExpired && (
                  <button
                    type="button"
                    onClick={() =>
                      handleClearOption(currentQuestion.questionId)
                    }
                    className="mt-4 text-xs font-medium text-muted-foreground underline-offset-2 hover:text-foreground hover:underline"
                  >
                    Clear selection
                  </button>
                )}
            </CardContent>

            <CardFooter className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setCurrentIndex((i) => Math.max(0, i - 1))}
                disabled={currentIndex === 0}
              >
                <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                Previous
              </Button>

              <p className="text-xs text-muted-foreground">
                Final submission will be enabled in Task 9.2
              </p>

              <Button
                variant="outline"
                size="sm"
                onClick={() =>
                  setCurrentIndex((i) =>
                    Math.min(questions.length - 1, i + 1)
                  )
                }
                disabled={currentIndex >= questions.length - 1}
              >
                Next
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Button>
            </CardFooter>
          </Card>

          {/* Question Navigator */}
          <Card className="h-fit">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-semibold">
                Questions
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-5 gap-2">
                {questions.map((q, idx) => {
                  const isAnswered = Boolean(answers[q.questionId]);
                  const isCurrent = idx === currentIndex;
                  return (
                    <button
                      key={q.questionId}
                      type="button"
                      onClick={() => setCurrentIndex(idx)}
                      aria-label={`Go to question ${idx + 1}${isAnswered ? " (answered)" : " (unanswered)"}`}
                      aria-current={isCurrent ? "step" : undefined}
                      className={cn(
                        "flex h-9 w-9 items-center justify-center rounded-md border text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                        isCurrent && "ring-2 ring-primary ring-offset-1",
                        isAnswered
                          ? "border-primary bg-primary text-primary-foreground"
                          : "border-border bg-surface text-foreground hover:bg-surface-subtle"
                      )}
                    >
                      {idx + 1}
                    </button>
                  );
                })}
              </div>

              <div className="flex flex-col gap-1.5 text-xs text-muted-foreground">
                <div className="flex items-center gap-2">
                  <span className="h-3 w-3 rounded-sm bg-primary" />
                  <span>Answered ({answeredCount})</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="h-3 w-3 rounded-sm border border-border bg-surface" />
                  <span>
                    Unanswered ({Math.max(0, questions.length - answeredCount)})
                  </span>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}
