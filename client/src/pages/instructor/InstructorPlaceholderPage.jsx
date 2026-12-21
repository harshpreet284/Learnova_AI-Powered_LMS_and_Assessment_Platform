import { Link } from "react-router-dom";
import { ArrowLeft, BarChart3, BookOpen, Sparkles } from "lucide-react";
import { EmptyState } from "@/components/shared/EmptyState";
import { PageHeader } from "@/components/shared/PageHeader";
import { Badge } from "@/components/ui/badge";

const SECTION_ICONS = {
  courses: BookOpen,
  questions: Sparkles,
  results: BarChart3,
};

export default function InstructorPlaceholderPage({
  section,
  title,
  description,
  phaseLabel,
  emptyTitle,
  emptyDescription,
}) {
  const Icon = SECTION_ICONS[section] || BookOpen;

  return (
    <div className="space-y-6">
      <PageHeader
        title={title}
        description={description}
        actions={<Badge variant="secondary">{phaseLabel}</Badge>}
      />

      <EmptyState
        icon={Icon}
        title={emptyTitle}
        description={emptyDescription}
        action={
          <Link
            to="/instructor"
            className="inline-flex h-9 items-center justify-center gap-2 rounded-lg border border-border-strong bg-surface px-3.5 text-sm font-medium text-foreground transition-colors hover:bg-surface-subtle focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Back to Overview
          </Link>
        }
      />
    </div>
  );
}
