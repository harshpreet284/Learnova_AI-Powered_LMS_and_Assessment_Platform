import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link, Navigate, useNavigate, useParams } from "react-router-dom";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Clock,
  Send,
} from "lucide-react";
import { ErrorState } from "@/components/shared/ErrorState";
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
import { useAuth } from "@/hooks/useAuth";
import { cn } from "@/lib/utils";
import {
  getStudentQuizAttempt,
  submitStudentQuizAttempt,
} from "@/services/student.service";

function getAnswerStorageKey(userId, quizId, attemptId) {
  if (!userId || !quizId || !attemptId) return null;
  return `learnova:attempt-answers:${userId}:${quizId}:${attemptId}`;
}

function readSavedAnswers(storageKey, validQuestions) {
  if (!storageKey || typeof window === "undefined") return {};
  try {
    const raw = window.sessionStorage.getItem(storageKey);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      return {};
    }

    const questionMap = new Map(
      validQuestions.map((q) => [q.questionId, new Set(q.options || [])])
    );

    const restored = {};
    for (const [questionId, selectedAnswer] of Object.entries(parsed)) {
      const options = questionMap.get(questionId);
      if (options && typeof selectedAnswer === "string" && options.has(selectedAnswer)) {
        restored[questionId] = selectedAnswer;
      }
    }
    return restored;
  } catch {
    return {};
  }
}

function writeSavedAnswers(storageKey, answers) {
  if (!storageKey || typeof window === "undefined") return;
  try {
    window.sessionStorage.setItem(storageKey, JSON.stringify(answers));
  } catch {
    // Ignore storage quota/access errors; in-memory state remains active.
  }
}

function clearSavedAnswers(storageKey) {
  if (!storageKey || typeof window === "undefined") return;
  try {
    window.sessionStorage.removeItem(storageKey);
  } catch {
    // Ignore storage access errors.
  }
}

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
  const navigate = useNavigate();
  const { user } = useAuth();

  const [attempt, setAttempt] = useState(null);
  const [quizTitle, setQuizTitle] = useState("");
  const [questions, setQuestions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [notStarted, setNotStarted] = useState(false);
  const [error, setError] = useState("");

  const [currentIndex, setCurrentIndex] = useState(0);
  const [answers, setAnswers] = useState({});
  const [remainingMs, setRemainingMs] = useState(null);

  const [confirmOpen, setConfirmOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState("");
  const [serverExpired, setServerExpired] = useState(false);

  const submitInFlightRef = useRef(false);
  const expirySubmitTriggeredRef = useRef(false);

  const storageKey = useMemo(
    () => getAnswerStorageKey(user?.id, quizId, attempt?.id),
    [user?.id, quizId, attempt?.id]
  );

  const loadRunner = useCallback(async () => {
    setLoading(true);
    setError("");
    setNotStarted(false);

    try {
      const attemptRes = await getStudentQuizAttempt(quizId);
      const data = attemptRes?.data || {};
      const loadedAttempt = data.attempt || null;
      const loadedQuestions = Array.isArray(data.questions)
        ? data.questions
        : [];

      setAttempt(loadedAttempt);
      setQuizTitle(data.quizTitle || "");
      setQuestions(loadedQuestions);

      const key = getAnswerStorageKey(user?.id, quizId, loadedAttempt?.id);

      if (
        loadedAttempt?.status === "submitted" ||
        loadedAttempt?.status === "expired"
      ) {
        clearSavedAnswers(key);
        if (loadedAttempt.status === "expired") {
          setServerExpired(true);
        }
        return;
      }

      if (loadedAttempt?.expiresAt) {
        const rem = Math.max(
          0,
          new Date(loadedAttempt.expiresAt).getTime() - Date.now()
        );
        setRemainingMs(rem);
      }

      // Restore only answers matching the recovered immutable snapshot.
      setAnswers(readSavedAnswers(key, loadedQuestions));
    } catch (err) {
      if (err?.status === 404) {
        setNotStarted(true);
      } else {
        setError(err?.message || "Unable to load your quiz attempt.");
      }
    } finally {
      setLoading(false);
    }
  }, [quizId, user?.id]);

  useEffect(() => {
    loadRunner();
  }, [loadRunner]);

  const buildSubmissionPayload = useCallback(
    () =>
      questions.map((q) => ({
        questionId: q.questionId,
        selectedAnswer:
          typeof answers[q.questionId] === "string"
            ? answers[q.questionId]
            : null,
      })),
    [questions, answers]
  );

  const performSubmit = useCallback(
    async ({ triggeredByExpiry = false } = {}) => {
      if (submitInFlightRef.current) return;
      submitInFlightRef.current = true;
      setSubmitting(true);
      setSubmitError("");
      setConfirmOpen(false);

      try {
        const payload = buildSubmissionPayload();
        await submitStudentQuizAttempt(quizId, payload);
        clearSavedAnswers(storageKey);
        navigate(`/student/quizzes/${quizId}/result`, { replace: true });
      } catch (err) {
        const message = String(err?.message || "");
        if (err?.status === 409) {
          // Terminal state confirmed by the server: clear saved answers.
          clearSavedAnswers(storageKey);
          if (message.toLowerCase().includes("expired")) {
            setServerExpired(true);
            setAttempt((prev) =>
              prev ? { ...prev, status: "expired" } : prev
            );
            setSubmitError(
              "Your attempt expired on the server before it could be submitted."
            );
          } else {
            navigate(`/student/quizzes/${quizId}/result`, { replace: true });
          }
        } else {
          // Recoverable network/server error: preserve sessionStorage answers.
          setSubmitError(
            triggeredByExpiry
              ? "The timer ended, but we could not confirm your submission with the server. Your answers are preserved—please try submitting again."
              : err?.message ||
                  "Unable to submit your quiz right now. Your answers are preserved—please try again."
          );
        }
      } finally {
        submitInFlightRef.current = false;
        setSubmitting(false);
      }
    },
    [buildSubmissionPayload, navigate, quizId, storageKey]
  );

  // Recalculate remaining time exclusively from server-provided expiresAt.
  useEffect(() => {
    if (!attempt?.expiresAt || attempt.status !== "in_progress" || serverExpired) {
      return undefined;
    }

    const expiryMs = new Date(attempt.expiresAt).getTime();
    const updateTimer = () => {
      const next = Math.max(0, expiryMs - Date.now());
      setRemainingMs(next);
      if (next <= 0 && !expirySubmitTriggeredRef.current) {
        expirySubmitTriggeredRef.current = true;
        performSubmit({ triggeredByExpiry: true });
      }
    };

    updateTimer();
    const intervalId = window.setInterval(updateTimer, 1000);
    return () => window.clearInterval(intervalId);
  }, [attempt?.expiresAt, attempt?.status, serverExpired, performSubmit]);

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
  const unansweredCount = Math.max(0, questions.length - answeredCount);

  const isExpired =
    serverExpired ||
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

  if (isSubmitted) {
    return <Navigate to={`/student/quizzes/${quizId}/result`} replace />;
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

  if (attempt.status === "expired" || serverExpired) {
    return (
      <div className="mx-auto max-w-2xl space-y-6">
        <Alert variant="warning">
          <AlertCircle className="h-4 w-4" aria-hidden="true" />
          <AlertTitle>Attempt expired</AlertTitle>
          <AlertDescription>
            {submitError ||
              "The server deadline for this attempt has passed. No further answers can be submitted."}
          </AlertDescription>
        </Alert>
        <div className="flex flex-wrap gap-3">
          <Button asChild>
            <Link to={`/student/quizzes/${quizId}/result`}>View Status</Link>
          </Button>
          <Button asChild variant="outline">
            <Link to="/student">Back to My Learning</Link>
          </Button>
        </div>
      </div>
    );
  }

  const handleSelectOption = (questionId, option) => {
    if (isExpired || submitting) return;
    setAnswers((prev) => {
      const next = { ...prev, [questionId]: option };
      writeSavedAnswers(storageKey, next);
      return next;
    });
  };

  const handleClearOption = (questionId) => {
    if (isExpired || submitting) return;
    setAnswers((prev) => {
      const next = { ...prev };
      delete next[questionId];
      writeSavedAnswers(storageKey, next);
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

      {submitError && (
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" aria-hidden="true" />
          <AlertTitle>Submission issue</AlertTitle>
          <AlertDescription>{submitError}</AlertDescription>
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
            Review your selected answers and submit before the server deadline.
          </AlertDescription>
        </Alert>
      )}

      {confirmOpen && (
        <Card className="border-primary/40 bg-primary-subtle/30">
          <CardHeader className="pb-2">
            <CardTitle className="text-base">Confirm final submission</CardTitle>
          </CardHeader>
          <CardContent className="space-y-1 text-sm text-muted-foreground">
            <p>
              Answered:{" "}
              <span className="font-semibold text-foreground">
                {answeredCount}
              </span>{" "}
              · Unanswered:{" "}
              <span className="font-semibold text-foreground">
                {unansweredCount}
              </span>
            </p>
            <p>
              Once submitted, you cannot change your answers or restart this
              quiz.
            </p>
          </CardContent>
          <CardFooter className="flex flex-wrap justify-end gap-2 pt-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setConfirmOpen(false)}
              disabled={submitting}
            >
              Cancel
            </Button>
            <Button
              size="sm"
              onClick={() => performSubmit({ triggeredByExpiry: false })}
              loading={submitting}
              disabled={submitting}
            >
              {!submitting && <Send className="h-4 w-4" aria-hidden="true" />}
              {submitting ? "Submitting..." : "Confirm & Submit"}
            </Button>
          </CardFooter>
        </Card>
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
                <fieldset
                  disabled={isExpired || submitting}
                  className="space-y-3"
                >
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
                          (isExpired || submitting) &&
                            "cursor-not-allowed opacity-70"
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
                !isExpired &&
                !submitting && (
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
                disabled={currentIndex === 0 || submitting}
              >
                <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                Previous
              </Button>

              <Button
                size="sm"
                onClick={() => setConfirmOpen(true)}
                disabled={submitting}
              >
                <Send className="h-4 w-4" aria-hidden="true" />
                Submit Quiz
              </Button>

              <Button
                variant="outline"
                size="sm"
                onClick={() =>
                  setCurrentIndex((i) =>
                    Math.min(questions.length - 1, i + 1)
                  )
                }
                disabled={currentIndex >= questions.length - 1 || submitting}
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
                      disabled={submitting}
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
                  <span>Unanswered ({unansweredCount})</span>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}
