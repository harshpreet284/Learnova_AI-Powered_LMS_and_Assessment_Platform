import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, BookOpen, Compass, User } from "lucide-react";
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
  enrollInCourse,
  getPublishedCourses,
  getStudentEnrollments,
} from "@/services/student.service";

function CatalogSkeleton() {
  return (
    <div className="grid gap-4 md:grid-cols-2">
      {[1, 2, 3, 4].map((item) => (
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
  );
}

export default function CourseCatalogPage() {
  const [courses, setCourses] = useState([]);
  const [enrolledIds, setEnrolledIds] = useState(new Set());
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [enrollingId, setEnrollingId] = useState(null);
  const [feedback, setFeedback] = useState(null);

  const loadCatalog = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [coursesRes, enrollmentsRes] = await Promise.all([
        getPublishedCourses(),
        getStudentEnrollments(),
      ]);
      setCourses(coursesRes?.data?.courses || []);
      const ids = new Set(
        (enrollmentsRes?.data?.enrollments || []).map((e) => e.courseId)
      );
      setEnrolledIds(ids);
    } catch (err) {
      setError(err?.message || "Unable to load published courses.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadCatalog();
  }, [loadCatalog]);

  const handleEnroll = async (course) => {
    setEnrollingId(course.id);
    setFeedback(null);
    try {
      await enrollInCourse(course.id);
      setEnrolledIds((prev) => {
        const next = new Set(prev);
        next.add(course.id);
        return next;
      });
      setFeedback({
        variant: "success",
        title: "Enrolled successfully",
        message: `You are now enrolled in "${course.title}".`,
      });
    } catch (err) {
      if (err?.status === 409) {
        setEnrolledIds((prev) => {
          const next = new Set(prev);
          next.add(course.id);
          return next;
        });
        setFeedback({
          variant: "default",
          title: "Already enrolled",
          message: `You are already enrolled in "${course.title}".`,
        });
      } else {
        setFeedback({
          variant: "destructive",
          title: "Enrollment failed",
          message: err?.message || "Could not enroll in this course. Please try again.",
        });
      }
    } finally {
      setEnrollingId(null);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Browse Courses"
        description="Explore published courses and enroll to access study materials and quizzes."
        actions={
          <Button asChild variant="outline">
            <Link to="/student">
              <BookOpen className="h-4 w-4" aria-hidden="true" />
              My Learning
            </Link>
          </Button>
        }
      />

      {feedback && (
        <Alert variant={feedback.variant}>
          <AlertTitle>{feedback.title}</AlertTitle>
          <AlertDescription>{feedback.message}</AlertDescription>
        </Alert>
      )}

      {loading ? (
        <CatalogSkeleton />
      ) : error ? (
        <ErrorState
          title="Could not load course catalog"
          description={error}
          onRetry={loadCatalog}
        />
      ) : courses.length === 0 ? (
        <EmptyState
          icon={Compass}
          title="No published courses available"
          description="Check back soon — published courses from instructors will appear here."
        />
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {courses.map((course) => {
            const isEnrolled = enrolledIds.has(course.id);
            const isEnrolling = enrollingId === course.id;
            const instructorName =
              typeof course.instructor === "object"
                ? course.instructor?.name
                : null;

            return (
              <Card key={course.id} className="flex h-full flex-col">
                <CardHeader className="space-y-2">
                  <div className="flex items-start justify-between gap-3">
                    <CardTitle className="text-base leading-snug">
                      {course.title}
                    </CardTitle>
                    {isEnrolled && <StatusBadge status="active" />}
                  </div>
                  {instructorName && (
                    <CardDescription className="flex items-center gap-1.5 text-xs">
                      <User className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>{instructorName}</span>
                    </CardDescription>
                  )}
                </CardHeader>

                <CardContent className="flex-1">
                  <p className="line-clamp-3 text-sm leading-relaxed text-muted-foreground">
                    {course.description}
                  </p>
                </CardContent>

                <CardFooter className="border-t border-border pt-4">
                  {isEnrolled ? (
                    <Button asChild size="sm" variant="outline">
                      <Link to={`/student/courses/${course.id}`}>
                        Open Course
                        <ArrowRight className="h-4 w-4" aria-hidden="true" />
                      </Link>
                    </Button>
                  ) : (
                    <Button
                      size="sm"
                      onClick={() => handleEnroll(course)}
                      loading={isEnrolling}
                      disabled={enrollingId !== null && !isEnrolling}
                    >
                      {isEnrolling ? "Enrolling..." : "Enroll in Course"}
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
