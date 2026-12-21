import { useEffect, useState } from "react";
import { AlertCircle } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export const TITLE_MIN = 3;
export const TITLE_MAX = 120;
export const DESCRIPTION_MIN = 10;
export const DESCRIPTION_MAX = 2000;

function validateCourseForm(values) {
  const errors = {};
  const title = values.title.trim();
  const description = values.description.trim();

  if (!title) {
    errors.title = "Course title is required";
  } else if (title.length < TITLE_MIN) {
    errors.title = `Course title must be at least ${TITLE_MIN} characters`;
  } else if (title.length > TITLE_MAX) {
    errors.title = `Course title cannot exceed ${TITLE_MAX} characters`;
  }

  if (!description) {
    errors.description = "Course description is required";
  } else if (description.length < DESCRIPTION_MIN) {
    errors.description = `Course description must be at least ${DESCRIPTION_MIN} characters`;
  } else if (description.length > DESCRIPTION_MAX) {
    errors.description = `Course description cannot exceed ${DESCRIPTION_MAX} characters`;
  }

  return errors;
}

export default function CourseForm({
  mode = "create",
  initialValues = { title: "", description: "" },
  onSubmit,
  onCancel,
}) {
  const isEdit = mode === "edit";
  const [form, setForm] = useState({
    title: initialValues.title || "",
    description: initialValues.description || "",
  });
  const [fieldErrors, setFieldErrors] = useState({});
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    setForm({
      title: initialValues.title || "",
      description: initialValues.description || "",
    });
    setFieldErrors({});
    setError("");
  }, [initialValues.title, initialValues.description, mode]);

  const handleChange = (event) => {
    const { name, value } = event.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    if (fieldErrors[name]) {
      setFieldErrors((prev) => ({ ...prev, [name]: "" }));
    }
    if (error) setError("");
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (submitting) return;
    setError("");

    const errors = validateCourseForm(form);
    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      return;
    }

    setSubmitting(true);
    try {
      await onSubmit({
        title: form.title.trim(),
        description: form.description.trim(),
      });
    } catch (err) {
      if (!err.status) {
        setError(
          "Unable to reach the server. Please check your connection and try again."
        );
      } else if (err.status === 401) {
        setError("Your session has expired. Please sign in again.");
      } else if (err.status === 403) {
        setError("You do not have permission to perform this action.");
      } else if (err.status === 404) {
        setError("This course could not be found. It may have been removed.");
      } else {
        setError(err.message || "Unable to save the course. Please try again.");
      }

      if (Array.isArray(err.errors) && err.errors.length > 0) {
        const mapped = {};
        for (const item of err.errors) {
          if (item.field) mapped[item.field] = item.message;
        }
        setFieldErrors(mapped);
      }
    } finally {
      setSubmitting(false);
    }
  };

  const idPrefix = isEdit ? "edit-course" : "create-course";

  return (
    <Card>
      <form onSubmit={handleSubmit} noValidate>
        <CardHeader>
          <CardTitle>{isEdit ? "Edit course" : "Create a new course"}</CardTitle>
          <CardDescription>
            {isEdit
              ? "Update the course title and description. Publication status is managed separately."
              : "New courses start as drafts so you can add materials and review questions before publishing."}
          </CardDescription>
        </CardHeader>

        <CardContent className="space-y-4">
          {error && (
            <Alert variant="destructive">
              <div className="flex items-start gap-2.5">
                <AlertCircle
                  className="mt-0.5 h-4 w-4 shrink-0 text-destructive"
                  aria-hidden="true"
                />
                <AlertDescription className="mt-0">{error}</AlertDescription>
              </div>
            </Alert>
          )}

          <div className="space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <Label htmlFor={`${idPrefix}-title`}>Course title</Label>
              <span className="text-xs tabular-nums text-subtle-foreground">
                {form.title.trim().length}/{TITLE_MAX}
              </span>
            </div>
            <Input
              id={`${idPrefix}-title`}
              name="title"
              type="text"
              value={form.title}
              onChange={handleChange}
              disabled={submitting}
              maxLength={TITLE_MAX}
              aria-invalid={Boolean(fieldErrors.title)}
              aria-describedby={
                fieldErrors.title ? `${idPrefix}-title-error` : undefined
              }
              placeholder="e.g., Introduction to Operating Systems"
            />
            {fieldErrors.title && (
              <p
                id={`${idPrefix}-title-error`}
                className="text-xs text-destructive"
              >
                {fieldErrors.title}
              </p>
            )}
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <Label htmlFor={`${idPrefix}-description`}>Description</Label>
              <span className="text-xs tabular-nums text-subtle-foreground">
                {form.description.trim().length}/{DESCRIPTION_MAX}
              </span>
            </div>
            <textarea
              id={`${idPrefix}-description`}
              name="description"
              rows={4}
              value={form.description}
              onChange={handleChange}
              disabled={submitting}
              maxLength={DESCRIPTION_MAX}
              aria-invalid={Boolean(fieldErrors.description)}
              aria-describedby={
                fieldErrors.description
                  ? `${idPrefix}-description-error`
                  : undefined
              }
              placeholder="Summarize what students will learn and how this course is structured."
              className="flex w-full rounded-lg border border-input bg-surface px-3 py-2 text-sm text-foreground placeholder:text-subtle-foreground transition-colors duration-150 focus-visible:border-ring focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/20 disabled:cursor-not-allowed disabled:bg-surface-subtle disabled:opacity-60 aria-[invalid=true]:border-destructive aria-[invalid=true]:focus-visible:border-destructive aria-[invalid=true]:focus-visible:ring-destructive/20"
            />
            {fieldErrors.description && (
              <p
                id={`${idPrefix}-description-error`}
                className="text-xs text-destructive"
              >
                {fieldErrors.description}
              </p>
            )}
          </div>
        </CardContent>

        <CardFooter className="flex flex-wrap items-center justify-end gap-2">
          {onCancel && (
            <Button
              type="button"
              variant="outline"
              onClick={onCancel}
              disabled={submitting}
            >
              Cancel
            </Button>
          )}
          <Button type="submit" loading={submitting}>
            {submitting
              ? isEdit
                ? "Saving changes..."
                : "Creating course..."
              : isEdit
                ? "Save changes"
                : "Create course"}
          </Button>
        </CardFooter>
      </form>
    </Card>
  );
}
