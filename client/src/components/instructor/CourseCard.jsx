import { Link } from "react-router-dom";
import { EyeOff, FileText, Globe, Pencil, Sparkles } from "lucide-react";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

function formatDate(iso) {
  if (!iso) return "";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleDateString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

export default function CourseCard({
  course,
  isUpdatingPublish = false,
  onEdit,
  onTogglePublish,
}) {
  const isPublished = Boolean(course.published);
  const updatedLabel = formatDate(course.updatedAt || course.createdAt);

  return (
    <Card className="flex h-full flex-col">
      <CardHeader className="pb-3">
        <div className="flex items-start justify-between gap-3">
          <CardTitle className="text-base leading-6">{course.title}</CardTitle>
          <StatusBadge status={isPublished ? "published" : "draft"} />
        </div>
      </CardHeader>

      <CardContent className="flex-1 pb-4">
        <p className="line-clamp-3 text-sm leading-5 text-muted-foreground">
          {course.description}
        </p>
        {updatedLabel && (
          <p className="mt-3 text-xs text-subtle-foreground">
            Updated {updatedLabel}
          </p>
        )}
      </CardContent>

      <CardFooter className="flex flex-wrap items-center justify-between gap-2 border-t border-border pt-4">
        <div className="flex flex-wrap items-center gap-2">
          <Link
            to={`/instructor/courses/${course.id}`}
            className="inline-flex h-8 items-center justify-center gap-1.5 rounded-lg border border-border-strong bg-surface px-3 text-xs font-medium text-foreground transition-colors hover:bg-surface-subtle focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
          >
            <FileText className="h-3.5 w-3.5" aria-hidden="true" />
            Materials
          </Link>

          <Link
            to={`/instructor/courses/${course.id}/questions`}
            className="inline-flex h-8 items-center justify-center gap-1.5 rounded-lg border border-border-strong bg-surface px-3 text-xs font-medium text-foreground transition-colors hover:bg-surface-subtle focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
          >
            <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
            Questions
          </Link>

          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => onEdit(course)}
            disabled={isUpdatingPublish}
          >
            <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
            Edit
          </Button>
        </div>

        <Button
          type="button"
          variant={isPublished ? "secondary" : "default"}
          size="sm"
          loading={isUpdatingPublish}
          onClick={() => onTogglePublish(course)}
        >
          {!isUpdatingPublish &&
            (isPublished ? (
              <EyeOff className="h-3.5 w-3.5" aria-hidden="true" />
            ) : (
              <Globe className="h-3.5 w-3.5" aria-hidden="true" />
            ))}
          {isUpdatingPublish
            ? isPublished
              ? "Unpublishing..."
              : "Publishing..."
            : isPublished
              ? "Unpublish"
              : "Publish"}
        </Button>
      </CardFooter>
    </Card>
  );
}
