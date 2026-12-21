import { useCallback, useEffect, useState } from "react";
import { AlertCircle, BookOpen, CheckCircle2, Plus, X } from "lucide-react";
import CourseCard from "@/components/instructor/CourseCard";
import CourseForm from "@/components/instructor/CourseForm";
import { EmptyState } from "@/components/shared/EmptyState";
import { ErrorState } from "@/components/shared/ErrorState";
import { LoadingState } from "@/components/shared/LoadingState";
import { PageHeader } from "@/components/shared/PageHeader";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import {
  createCourse,
  getTeachingCourses,
  setCoursePublished,
  updateCourse,
} from "@/services/course.service";

function getSafeErrorMessage(err, fallback) {
  if (!err?.status) {
    return "Unable to reach the server. Please check your connection and try again.";
  }
  if (err.status === 401) {
    return "Your session has expired. Please sign in again.";
  }
  if (err.status === 403) {
    return "You do not have permission to manage this course.";
  }
  if (err.status === 404) {
    return "This course could not be found.";
  }
  return err.message || fallback;
}

export default function CoursesPage() {
  const [courses, setCourses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [feedback, setFeedback] = useState(null);
  const [formState, setFormState] = useState({ mode: null, course: null });
  const [publishingCourseId, setPublishingCourseId] = useState(null);

  const loadCourses = useCallback(async () => {
    setLoading(true);
    setLoadError("");
    try {
      const response = await getTeachingCourses();
      setCourses(response.data?.courses || []);
    } catch (err) {
      setLoadError(
        getSafeErrorMessage(err, "Unable to load your courses right now.")
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadCourses();
  }, [loadCourses]);

  const openCreateForm = () => {
    setFeedback(null);
    setFormState({ mode: "create", course: null });
  };

  const openEditForm = (course) => {
    setFeedback(null);
    setFormState({ mode: "edit", course });
  };

  const closeForm = () => {
    setFormState({ mode: null, course: null });
  };

  const handleCreate = async (values) => {
    const response = await createCourse(values);
    const created = response.data?.course;
    if (created) {
      setCourses((prev) => [created, ...prev]);
    } else {
      await loadCourses();
    }
    closeForm();
    setFeedback({
      variant: "success",
      message: "Course created as a draft.",
    });
  };

  const handleUpdate = async (values) => {
    const courseId = formState.course?.id;
    const response = await updateCourse(courseId, values);
    const updated = response.data?.course;
    if (updated) {
      setCourses((prev) =>
        prev.map((item) => (item.id === updated.id ? updated : item))
      );
    } else {
      await loadCourses();
    }
    closeForm();
    setFeedback({
      variant: "success",
      message: "Course updated successfully.",
    });
  };

  const handleTogglePublish = async (course) => {
    if (publishingCourseId) return;
    setFeedback(null);
    setPublishingCourseId(course.id);

    const nextPublished = !course.published;
    try {
      const response = await setCoursePublished(course.id, nextPublished);
      const updated = response.data?.course;
      if (updated) {
        setCourses((prev) =>
          prev.map((item) => (item.id === updated.id ? updated : item))
        );
      } else {
        await loadCourses();
      }
      setFeedback({
        variant: "success",
        message: nextPublished
          ? `"${course.title}" is now published.`
          : `"${course.title}" has been moved back to draft.`,
      });
    } catch (err) {
      setFeedback({
        variant: "destructive",
        message: getSafeErrorMessage(
          err,
          "Unable to update publication status."
        ),
      });
    } finally {
      setPublishingCourseId(null);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Courses"
        description="Create draft courses, update descriptions, and publish courses when they are ready for students."
        actions={
          formState.mode !== "create" && (
            <Button onClick={openCreateForm}>
              <Plus className="h-4 w-4" aria-hidden="true" />
              Create Course
            </Button>
          )
        }
      />

      {feedback && (
        <Alert variant={feedback.variant}>
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-start gap-2.5">
              {feedback.variant === "success" ? (
                <CheckCircle2
                  className="mt-0.5 h-4 w-4 shrink-0 text-success"
                  aria-hidden="true"
                />
              ) : (
                <AlertCircle
                  className="mt-0.5 h-4 w-4 shrink-0 text-destructive"
                  aria-hidden="true"
                />
              )}
              <AlertDescription className="mt-0">
                {feedback.message}
              </AlertDescription>
            </div>
            <button
              type="button"
              onClick={() => setFeedback(null)}
              aria-label="Dismiss message"
              className="rounded-md p-0.5 opacity-70 transition hover:opacity-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </Alert>
      )}

      {formState.mode === "create" && (
        <CourseForm
          mode="create"
          onSubmit={handleCreate}
          onCancel={closeForm}
        />
      )}

      {formState.mode === "edit" && formState.course && (
        <CourseForm
          mode="edit"
          initialValues={{
            title: formState.course.title,
            description: formState.course.description,
          }}
          onSubmit={handleUpdate}
          onCancel={closeForm}
        />
      )}

      {loading ? (
        <LoadingState
          variant="cards"
          count={3}
          message="Loading your courses..."
        />
      ) : loadError ? (
        <ErrorState
          title="Could not load courses"
          description={loadError}
          onRetry={loadCourses}
        />
      ) : courses.length === 0 ? (
        <EmptyState
          icon={BookOpen}
          title="No courses yet"
          description="Create your first draft course to organize study materials and build assessments."
          action={
            formState.mode !== "create" && (
              <Button onClick={openCreateForm}>
                <Plus className="h-4 w-4" aria-hidden="true" />
                Create Course
              </Button>
            )
          }
        />
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {courses.map((course) => (
            <CourseCard
              key={course.id}
              course={course}
              isUpdatingPublish={publishingCourseId === course.id}
              onEdit={openEditForm}
              onTogglePublish={handleTogglePublish}
            />
          ))}
        </div>
      )}
    </div>
  );
}
