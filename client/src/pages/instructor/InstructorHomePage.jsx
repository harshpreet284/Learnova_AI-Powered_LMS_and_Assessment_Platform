import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  BarChart3,
  BookOpen,
  CheckCircle2,
  FileUp,
  Send,
  Sparkles,
} from "lucide-react";
import { EmptyState } from "@/components/shared/EmptyState";
import { ErrorState } from "@/components/shared/ErrorState";
import { LoadingState } from "@/components/shared/LoadingState";
import { PageHeader } from "@/components/shared/PageHeader";
import { StatusBadge } from "@/components/shared/StatusBadge";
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
import { useAuth } from "@/hooks/useAuth";
import { getTeachingCourses } from "@/services/course.service";

const AUTHORING_WORKFLOW = [
  {
    step: 1,
    title: "Create a course",
    description:
      "Set up a course title, description, and draft workspace before adding materials.",
    icon: BookOpen,
    status: "published",
  },
  {
    step: 2,
    title: "Upload study materials",
    description:
      "Attach PDF or DOCX documents stored privately with automatic text extraction.",
    icon: FileUp,
  },
  {
    step: 3,
    title: "Generate AI questions",
    description:
      "Draft grounded multiple-choice questions from your extracted document content.",
    icon: Sparkles,
  },
  {
    step: 4,
    title: "Review and approve",
    description:
      "Edit, approve, or reject every generated question before it can be published.",
    icon: CheckCircle2,
  },
  {
    step: 5,
    title: "Publish quizzes",
    description:
      "Configure duration and publish a snapshotted assessment to enrolled students.",
    icon: Send,
  },
  {
    step: 6,
    title: "Review student results",
    description:
      "Inspect server-calculated scores and submission timestamps for courses you own.",
    icon: BarChart3,
  },
];

export default function InstructorHomePage() {
  const { user } = useAuth();
  const [courses, setCourses] = useState([]);
  const [loadingCourses, setLoadingCourses] = useState(true);
  const [coursesError, setCoursesError] = useState("");

  const loadCourses = useCallback(async () => {
    setLoadingCourses(true);
    setCoursesError("");
    try {
      const response = await getTeachingCourses();
      setCourses(response?.data?.courses || []);
    } catch (err) {
      setCoursesError(
        err?.message || "Unable to load your courses. Please try again."
      );
    } finally {
      setLoadingCourses(false);
    }
  }, []);

  useEffect(() => {
    loadCourses();
  }, [loadCourses]);

  return (
    <div className="space-y-8">
      <PageHeader
        title={`Welcome, ${user?.name || "Instructor"}`}
        description="Your authoring studio for turning course materials into reviewed, timed assessments."
        actions={
          <Link
            to="/instructor/courses"
            className="inline-flex h-10 items-center justify-center gap-2 rounded-lg bg-primary px-4 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
          >
            Go to Courses
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        }
      />

      <section aria-labelledby="workflow-heading" className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2
              id="workflow-heading"
              className="text-lg font-semibold leading-6 tracking-tight text-foreground"
            >
              Course-to-assessment workflow
            </h2>
            <p className="mt-0.5 text-sm text-muted-foreground">
              Every assessment moves through these six stages—AI output always requires your approval.
            </p>
          </div>
          <Badge variant="outline">Instructor Studio</Badge>
        </div>

        <ol className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {AUTHORING_WORKFLOW.map(({ step, title, description, icon: Icon, phase, status }) => (
            <li key={step}>
              <Card className="flex h-full flex-col">
                <CardHeader className="pb-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary-subtle text-primary">
                      <Icon className="h-4 w-4" aria-hidden="true" />
                    </span>
                  </div>
                  <CardTitle className="mt-3 text-base">
                    <span className="mr-1.5 tabular-nums text-subtle-foreground">
                      {step}.
                    </span>
                    {title}
                  </CardTitle>
                  <CardDescription>{description}</CardDescription>
                </CardHeader>
                <CardContent className="mt-auto pt-0">
                  {status === "published" && (
                    <p className="text-xs text-subtle-foreground">
                      
                    </p>
                  )}
                </CardContent>
              </Card>
            </li>
          ))}
        </ol>
      </section>

      <section aria-labelledby="teaching-courses-heading" className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2
            id="teaching-courses-heading"
            className="text-lg font-semibold leading-6 tracking-tight text-foreground"
          >
            Your courses
          </h2>
          {courses.length > 0 && (
            <Link
              to="/instructor/courses"
              className="inline-flex items-center gap-1 text-sm font-medium text-primary hover:text-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              Manage all
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          )}
        </div>

        {loadingCourses ? (
          <LoadingState message="Loading your courses..." />
        ) : coursesError ? (
          <ErrorState
            title="Could not load your courses"
            description={coursesError}
            onRetry={loadCourses}
          />
        ) : courses.length === 0 ? (
          <EmptyState
            icon={BookOpen}
            title="Manage your courses"
            description="Create draft courses, edit titles and descriptions, and publish courses when they are ready for students."
            action={
              <Link to="/instructor/courses">
                <Button size="sm">
                  Open Courses
                </Button>
              </Link>
            }
          />
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {courses.map((course) => (
              <Card key={course.id} className="flex h-full flex-col">
                <CardHeader className="pb-3">
                  <div className="flex items-start justify-between gap-2">
                    <CardTitle className="line-clamp-2 text-base leading-snug">
                      {course.title}
                    </CardTitle>
                    <StatusBadge
                      status={course.published ? "published" : "draft"}
                    />
                  </div>
                  <CardDescription className="line-clamp-3">
                    {course.description}
                  </CardDescription>
                </CardHeader>
                <CardFooter className="mt-auto border-t border-border pt-3">
                  <Link to={`/instructor/courses/${course.id}`}>
                    <Button variant="outline" size="sm">
                      Manage Course
                      <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </Button>
                  </Link>
                </CardFooter>
              </Card>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
