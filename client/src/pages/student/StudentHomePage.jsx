import { Link } from "react-router-dom";
import { ArrowRight, BookOpen, ClipboardCheck, Compass } from "lucide-react";
import { EmptyState } from "@/components/shared/EmptyState";
import { PageHeader } from "@/components/shared/PageHeader";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { useAuth } from "@/hooks/useAuth";

export default function StudentHomePage() {
  const { user } = useAuth();

  return (
    <div className="space-y-8">
      <PageHeader
        title="My Learning"
        description={`Welcome back, ${user?.name || "Student"}. Continue your enrolled courses, access study materials, and keep track of your assessments.`}
        actions={
          <Link
            to="/student/courses"
            className="inline-flex h-10 items-center justify-center gap-2 rounded-lg bg-primary px-4 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
          >
            <Compass className="h-4 w-4" aria-hidden="true" />
            Browse Courses
          </Link>
        }
      />

      {/* Continue learning highlight without fabricated progress */}
      <Card>
        <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-1">
            <Badge variant="default" className="w-fit">
              Getting started
            </Badge>
            <CardTitle className="mt-1">Ready when your courses are</CardTitle>
            <CardDescription className="max-w-xl">
              Once instructors publish courses and enrollment opens in Phase 8, your active courses and in-progress quizzes will appear right here for quick continuation.
            </CardDescription>
          </div>
          <Link
            to="/student/courses"
            className="inline-flex h-9 shrink-0 items-center justify-center gap-2 rounded-lg border border-border-strong bg-surface px-3.5 text-sm font-medium text-foreground transition-colors hover:bg-surface-subtle focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
          >
            Explore catalog
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </CardHeader>
      </Card>

      {/* Spacious learning sections */}
      <div className="grid gap-6 lg:grid-cols-3">
        <section
          aria-labelledby="enrolled-courses-heading"
          className="space-y-4 lg:col-span-2"
        >
          <div className="flex items-center justify-between gap-2">
            <h2
              id="enrolled-courses-heading"
              className="text-lg font-semibold leading-6 tracking-tight text-foreground"
            >
              Enrolled courses
            </h2>
            <Link
              to="/student/courses"
              className="text-sm font-medium text-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              Browse all
            </Link>
          </div>
          <EmptyState
            icon={BookOpen}
            title="You are not enrolled in any courses yet"
            description="Published courses will be available to browse and enroll in once course enrollment is implemented."
            action={
              <Link
                to="/student/courses"
                className="inline-flex h-9 items-center justify-center gap-2 rounded-lg border border-border-strong bg-surface px-3.5 text-sm font-medium text-foreground transition-colors hover:bg-surface-subtle focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
              >
                <Compass className="h-4 w-4" aria-hidden="true" />
                Browse Courses
              </Link>
            }
          />
        </section>

        <section
          aria-labelledby="recent-attempts-heading"
          className="space-y-4"
        >
          <div className="flex items-center justify-between gap-2">
            <h2
              id="recent-attempts-heading"
              className="text-lg font-semibold leading-6 tracking-tight text-foreground"
            >
              Recent attempts
            </h2>
            <Link
              to="/student/attempts"
              className="text-sm font-medium text-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              View all
            </Link>
          </div>
          <Card>
            <CardContent className="pt-6">
              <div className="flex flex-col items-center py-6 text-center">
                <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-xl bg-surface-subtle text-muted-foreground">
                  <ClipboardCheck className="h-5 w-5" aria-hidden="true" />
                </div>
                <p className="text-sm font-semibold text-foreground">
                  No quiz attempts yet
                </p>
                <p className="mt-1 text-xs leading-5 text-muted-foreground">
                  Completed scores and active quiz sessions will appear here after assessments launch in Phase 9.
                </p>
              </div>
            </CardContent>
          </Card>
        </section>
      </div>
    </div>
  );
}
