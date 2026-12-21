import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  ClipboardCheck,
  Compass,
  Percent,
} from "lucide-react";
import { EmptyState } from "@/components/shared/EmptyState";
import { ErrorState } from "@/components/shared/ErrorState";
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
import { Skeleton } from "@/components/ui/skeleton";
import { useAuth } from "@/hooks/useAuth";
import {
  getStudentEnrollments,
  getStudentProgress,
} from "@/services/student.service";

function formatDate(dateString) {
  if (!dateString) return "—";
  const date = new Date(dateString);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleDateString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

function DashboardSkeleton() {
  return (
    <div className="space-y-8">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[1, 2, 3, 4].map((item) => (
          <Card key={item}>
            <CardHeader className="pb-2">
              <Skeleton className="h-4 w-24" />
            </CardHeader>
            <CardContent>
              <Skeleton className="h-7 w-14" />
            </CardContent>
          </Card>
        ))}
      </div>
      <div className="grid gap-4 md:grid-cols-2">
        {[1, 2].map((item) => (
          <Card key={item}>
            <CardHeader className="space-y-2">
              <Skeleton className="h-5 w-2/3" />
              <Skeleton className="h-4 w-1/3" />
            </CardHeader>
            <CardContent className="space-y-2">
              <Skeleton className="h-4 w-full" />
              <Skeleton className="h-4 w-4/5" />
            </CardContent>
            <CardFooter>
              <Skeleton className="h-9 w-28" />
            </CardFooter>
          </Card>
        ))}
      </div>
    </div>
  );
}

export default function StudentHomePage() {
  const { user } = useAuth();
  const [enrollments, setEnrollments] = useState([]);
  const [progress, setProgress] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [enrRes, progRes] = await Promise.all([
        getStudentEnrollments(),
        getStudentProgress(),
      ]);
      setEnrollments(enrRes?.data?.enrollments || []);
      setProgress(progRes?.data?.progress || null);
    } catch (err) {
      setError(err?.message || "Unable to load your learning dashboard.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  const firstName = user?.name?.trim().split(/\s+/)[0] || "Student";
  const hasSubmissions = (progress?.totalSubmittedQuizzes || 0) > 0;
  const recentAttempts = progress?.recentAttempts || [];

  return (
    <div className="space-y-8">
      <PageHeader
        title={`Welcome back, ${firstName}`}
        description="Track your enrolled courses, study materials, and quiz progress."
        actions={
          <Button asChild>
            <Link to="/student/courses">
              <Compass className="h-4 w-4" aria-hidden="true" />
              Browse Courses
            </Link>
          </Button>
        }
      />

      {loading ? (
        <DashboardSkeleton />
      ) : error ? (
        <ErrorState
          title="Could not load dashboard"
          description={error}
          onRetry={loadDashboard}
        />
      ) : (
        <>
          {/* Progress Summary (real backend data only) */}
          <section className="space-y-3" aria-labelledby="progress-heading">
            <h2
              id="progress-heading"
              className="text-base font-semibold tracking-tight text-foreground"
            >
              Quiz Progress
            </h2>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <Card>
                <CardHeader className="flex flex-row items-center justify-between pb-2">
                  <CardDescription className="text-xs font-medium">
                    Enrolled Courses
                  </CardDescription>
                  <BookOpen
                    className="h-4 w-4 text-muted-foreground"
                    aria-hidden="true"
                  />
                </CardHeader>
                <CardContent>
                  <p className="text-2xl font-semibold tracking-tight text-foreground">
                    {enrollments.length}
                  </p>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="flex flex-row items-center justify-between pb-2">
                  <CardDescription className="text-xs font-medium">
                    Submitted Quizzes
                  </CardDescription>
                  <ClipboardCheck
                    className="h-4 w-4 text-muted-foreground"
                    aria-hidden="true"
                  />
                </CardHeader>
                <CardContent>
                  <p className="text-2xl font-semibold tracking-tight text-foreground">
                    {progress?.totalSubmittedQuizzes ?? 0}
                  </p>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="flex flex-row items-center justify-between pb-2">
                  <CardDescription className="text-xs font-medium">
                    Correct Answers
                  </CardDescription>
                  <CheckCircle2
                    className="h-4 w-4 text-muted-foreground"
                    aria-hidden="true"
                  />
                </CardHeader>
                <CardContent>
                  <p className="text-2xl font-semibold tracking-tight text-foreground">
                    {hasSubmissions
                      ? `${progress.totalCorrectAnswers}/${progress.totalQuestionsAttempted}`
                      : "0"}
                  </p>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="flex flex-row items-center justify-between pb-2">
                  <CardDescription className="text-xs font-medium">
                    Overall Accuracy
                  </CardDescription>
                  <Percent
                    className="h-4 w-4 text-muted-foreground"
                    aria-hidden="true"
                  />
                </CardHeader>
                <CardContent>
                  <p className="text-2xl font-semibold tracking-tight text-foreground">
                    {hasSubmissions ? `${progress.overallPercentage}%` : "—"}
                  </p>
                </CardContent>
              </Card>
            </div>
          </section>

          {/* Enrolled Courses */}
          <section className="space-y-4" aria-labelledby="courses-heading">
            <div className="flex items-center justify-between gap-4">
              <div>
                <h2
                  id="courses-heading"
                  className="text-lg font-semibold tracking-tight text-foreground"
                >
                  My Enrolled Courses
                </h2>
                <p className="text-sm text-muted-foreground">
                  Open a course to access study materials and available quizzes.
                </p>
              </div>
              {enrollments.length > 0 && (
                <Button asChild variant="ghost" size="sm">
                  <Link to="/student/courses">
                    Browse more
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </Link>
                </Button>
              )}
            </div>

            {enrollments.length === 0 ? (
              <EmptyState
                icon={BookOpen}
                title="No enrolled courses yet"
                description="Browse published courses and enroll to start accessing materials and assessments."
                action={
                  <Button asChild>
                    <Link to="/student/courses">Browse Courses</Link>
                  </Button>
                }
              />
            ) : (
              <div className="grid gap-4 md:grid-cols-2">
                {enrollments.map((enrollment) => {
                  const course = enrollment.course;
                  const courseTitle = course?.title || "Course unavailable";
                  const courseDescription =
                    course?.description ||
                    "Course details are currently unavailable.";
                  const isPublished = Boolean(course?.published);

                  return (
                    <Card key={enrollment.id} className="flex h-full flex-col">
                      <CardHeader className="space-y-2">
                        <div className="flex items-start justify-between gap-3">
                          <CardTitle className="text-base leading-snug">
                            {courseTitle}
                          </CardTitle>
                          <StatusBadge status={enrollment.status} />
                        </div>
                        <CardDescription className="text-xs">
                          Enrolled {formatDate(enrollment.enrolledAt)}
                          {!isPublished && " · Unpublished"}
                        </CardDescription>
                      </CardHeader>

                      <CardContent className="flex-1">
                        <p className="line-clamp-3 text-sm leading-relaxed text-muted-foreground">
                          {courseDescription}
                        </p>
                      </CardContent>

                      <CardFooter className="border-t border-border pt-4">
                        <Button asChild size="sm" variant="outline">
                          <Link to={`/student/courses/${enrollment.courseId}`}>
                            Open Course
                            <ArrowRight className="h-4 w-4" aria-hidden="true" />
                          </Link>
                        </Button>
                      </CardFooter>
                    </Card>
                  );
                })}
              </div>
            )}
          </section>

          {/* Recent Quiz Activity */}
          <section className="space-y-4" aria-labelledby="activity-heading">
            <div>
              <h2
                id="activity-heading"
                className="text-lg font-semibold tracking-tight text-foreground"
              >
                Recent Quiz Activity
              </h2>
              <p className="text-sm text-muted-foreground">
                Your latest submitted quiz attempts and server-calculated scores.
              </p>
            </div>

            {recentAttempts.length === 0 ? (
              <EmptyState
                icon={ClipboardCheck}
                title="No quiz attempts submitted yet"
                description="Once you complete and submit a quiz, your results will appear here."
              />
            ) : (
              <Card>
                <CardContent className="divide-y divide-border p-0">
                  {recentAttempts.map((attempt) => (
                    <div
                      key={attempt.attemptId}
                      className="flex flex-col gap-2 p-4 sm:flex-row sm:items-center sm:justify-between"
                    >
                      <div className="min-w-0 space-y-0.5">
                        <p className="truncate text-sm font-medium text-foreground">
                          {attempt.quizTitle}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          Submitted {formatDate(attempt.submittedAt)}
                        </p>
                      </div>
                      <div className="flex shrink-0 items-center gap-3 text-sm">
                        <span className="font-medium text-foreground">
                          {attempt.score}/{attempt.totalQuestions}
                        </span>
                        <StatusBadge status="completed" />
                        <span className="min-w-[48px] text-right font-semibold text-primary">
                          {attempt.percentage}%
                        </span>
                      </div>
                    </div>
                  ))}
                </CardContent>
              </Card>
            )}
          </section>
        </>
      )}
    </div>
  );
}
