import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";
import {
  ArrowLeft,
  BarChart3,
  ClipboardCheck,
  Percent,
  TrendingDown,
  TrendingUp,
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
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { getCourseById } from "@/services/course.service";
import { getCourseQuizzes, getCourseResults } from "@/services/quiz.service";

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

function formatPercent(value) {
  if (typeof value !== "number" || !Number.isFinite(value)) return "—";
  return `${Math.round(value * 100) / 100}%`;
}

export default function CourseResultsPage() {
  const { courseId } = useParams();

  const [course, setCourse] = useState(null);
  const [quizzes, setQuizzes] = useState([]);
  const [results, setResults] = useState([]);
  const [limit, setLimit] = useState(100);
  const [selectedQuizId, setSelectedQuizId] = useState("all");

  const [loading, setLoading] = useState(true);
  const [resultsLoading, setResultsLoading] = useState(false);
  const [error, setError] = useState("");

  const loadInitialData = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [courseRes, quizzesRes, resultsRes] = await Promise.all([
        getCourseById(courseId),
        getCourseQuizzes(courseId),
        getCourseResults(courseId),
      ]);
      setCourse(courseRes?.data?.course || null);
      setQuizzes(quizzesRes?.data?.quizzes || []);
      setResults(resultsRes?.data?.results || []);
      if (typeof resultsRes?.data?.limit === "number") {
        setLimit(resultsRes.data.limit);
      }
    } catch (err) {
      setError(
        err?.message || "Unable to load course results. Please try again."
      );
    } finally {
      setLoading(false);
    }
  }, [courseId]);

  useEffect(() => {
    loadInitialData();
  }, [loadInitialData]);

  const handleQuizFilterChange = async (event) => {
    const nextQuizId = event.target.value;
    setSelectedQuizId(nextQuizId);
    setResultsLoading(true);
    setError("");
    try {
      const res = await getCourseResults(courseId, { quizId: nextQuizId });
      setResults(res?.data?.results || []);
      if (typeof res?.data?.limit === "number") {
        setLimit(res.data.limit);
      }
    } catch (err) {
      setError(
        err?.message || "Unable to filter results. Please try again."
      );
    } finally {
      setResultsLoading(false);
    }
  };

  const summary = useMemo(() => {
    const validPercentages = results
      .map((r) => r.percentage)
      .filter((p) => typeof p === "number" && Number.isFinite(p));

    if (validPercentages.length === 0) {
      return {
        submittedCount: results.length,
        average: null,
        highest: null,
        lowest: null,
      };
    }

    const sum = validPercentages.reduce((acc, p) => acc + p, 0);
    return {
      submittedCount: results.length,
      average: sum / validPercentages.length,
      highest: Math.max(...validPercentages),
      lowest: Math.min(...validPercentages),
    };
  }, [results]);

  if (loading) {
    return <LoadingState message="Loading course results..." />;
  }

  if (error && results.length === 0 && !course) {
    return (
      <div className="space-y-4">
        <Button asChild variant="ghost" size="sm" className="-ml-2">
          <Link to={`/instructor/courses/${courseId}`}>
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Back to Course
          </Link>
        </Button>
        <ErrorState
          title="Could not load results"
          description={error}
          onRetry={loadInitialData}
        />
      </div>
    );
  }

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
          title="Results"
          description={`Submitted quiz outcomes for ${course?.title || "this course"}.`}
          actions={
            <Button asChild variant="outline" size="sm">
              <Link to={`/instructor/courses/${courseId}/quizzes`}>
                Manage Quizzes
              </Link>
            </Button>
          }
        />
      </div>

      {/* Overview cards (derived strictly from currently returned submitted attempts) */}
      <section className="space-y-2" aria-label="Results summary">
        <p className="text-xs text-muted-foreground">
          Metrics below are calculated only from the currently returned
          submitted attempts.
        </p>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardDescription className="text-xs font-medium">
                Attempts Shown
              </CardDescription>
              <ClipboardCheck
                className="h-4 w-4 text-muted-foreground"
                aria-hidden="true"
              />
            </CardHeader>
            <CardContent>
              <p className="text-2xl font-semibold tracking-tight text-foreground">
                {summary.submittedCount}
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardDescription className="text-xs font-medium">
                Average Accuracy (Shown)
              </CardDescription>
              <Percent
                className="h-4 w-4 text-muted-foreground"
                aria-hidden="true"
              />
            </CardHeader>
            <CardContent>
              <p className="text-2xl font-semibold tracking-tight text-primary">
                {formatPercent(summary.average)}
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardDescription className="text-xs font-medium">
                Highest Score (Shown)
              </CardDescription>
              <TrendingUp
                className="h-4 w-4 text-muted-foreground"
                aria-hidden="true"
              />
            </CardHeader>
            <CardContent>
              <p className="text-2xl font-semibold tracking-tight text-foreground">
                {formatPercent(summary.highest)}
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardDescription className="text-xs font-medium">
                Lowest Score (Shown)
              </CardDescription>
              <TrendingDown
                className="h-4 w-4 text-muted-foreground"
                aria-hidden="true"
              />
            </CardHeader>
            <CardContent>
              <p className="text-2xl font-semibold tracking-tight text-foreground">
                {formatPercent(summary.lowest)}
              </p>
            </CardContent>
          </Card>
        </div>
      </section>

      {/* Filter */}
      {quizzes.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Label htmlFor="results-quiz-filter" className="text-sm">
              Filter by quiz
            </Label>
            <select
              id="results-quiz-filter"
              value={selectedQuizId}
              onChange={handleQuizFilterChange}
              disabled={resultsLoading}
              className="h-9 rounded-md border border-input bg-surface px-3 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50"
            >
              <option value="all">All quizzes</option>
              {quizzes.map((quiz) => (
                <option key={quiz.id} value={quiz.id}>
                  {quiz.title}
                </option>
              ))}
            </select>
          </div>
          {results.length === limit && (
            <p className="text-xs text-amber-700">
              Results reached the API limit ({limit}) and may be truncated. The
              displayed metrics may not represent all submissions.
            </p>
          )}
        </div>
      )}

      {error && (
        <ErrorState
          title="Could not refresh results"
          description={error}
          onRetry={loadInitialData}
        />
      )}

      {resultsLoading ? (
        <LoadingState message="Filtering results..." />
      ) : results.length === 0 ? (
        <EmptyState
          icon={BarChart3}
          title="No submitted attempts yet"
          description={
            selectedQuizId === "all"
              ? "Student quiz results will appear here once attempts are submitted for this course."
              : "No students have submitted this quiz yet."
          }
        />
      ) : (
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base">Student Submissions</CardTitle>
            <CardDescription>
              Only submitted attempts are included. Student email addresses and
              answer keys are not exposed.
            </CardDescription>
          </CardHeader>
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[640px] border-collapse text-left text-sm">
                <thead>
                  <tr className="border-y border-border bg-surface-subtle text-xs font-medium text-muted-foreground">
                    <th className="px-4 py-3">Student</th>
                    <th className="px-4 py-3">Quiz</th>
                    <th className="px-4 py-3">Score</th>
                    <th className="px-4 py-3">Accuracy</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3">Submitted</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {results.map((item) => (
                    <tr
                      key={item.attemptId}
                      className="transition-colors hover:bg-surface-subtle/50"
                    >
                      <td className="px-4 py-3 font-medium text-foreground">
                        {item.student?.name || "Student"}
                      </td>
                      <td className="px-4 py-3 text-muted-foreground">
                        {item.quiz?.title || "Untitled quiz"}
                      </td>
                      <td className="px-4 py-3 font-medium text-foreground">
                        {item.score ?? 0} / {item.totalQuestions}
                      </td>
                      <td className="px-4 py-3 font-semibold text-primary">
                        {formatPercent(item.percentage)}
                      </td>
                      <td className="px-4 py-3">
                        <StatusBadge status="submitted" />
                      </td>
                      <td className="px-4 py-3 text-muted-foreground">
                        {formatDateTime(item.submittedAt)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
