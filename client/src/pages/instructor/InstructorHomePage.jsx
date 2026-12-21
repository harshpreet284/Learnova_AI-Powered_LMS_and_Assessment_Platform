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
import { PageHeader } from "@/components/shared/PageHeader";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { useAuth } from "@/hooks/useAuth";

const AUTHORING_WORKFLOW = [
  {
    step: 1,
    title: "Create a course",
    description:
      "Set up a course title, description, and draft workspace before adding materials.",
    icon: BookOpen,
    phase: "Available",
    status: "published",
  },
  {
    step: 2,
    title: "Upload study materials",
    description:
      "Attach PDF or DOCX documents stored privately with automatic text extraction.",
    icon: FileUp,
    phase: "Phase 5",
  },
  {
    step: 3,
    title: "Generate AI questions",
    description:
      "Draft grounded multiple-choice questions from your extracted document content.",
    icon: Sparkles,
    phase: "Phase 6",
  },
  {
    step: 4,
    title: "Review and approve",
    description:
      "Edit, approve, or reject every generated question before it can be published.",
    icon: CheckCircle2,
    phase: "Phase 7",
  },
  {
    step: 5,
    title: "Publish quizzes",
    description:
      "Configure duration and publish a snapshotted assessment to enrolled students.",
    icon: Send,
    phase: "Phase 7",
  },
  {
    step: 6,
    title: "Review student results",
    description:
      "Inspect server-calculated scores and submission timestamps for courses you own.",
    icon: BarChart3,
    phase: "Phase 9",
  },
];

export default function InstructorHomePage() {
  const { user } = useAuth();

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
                    <StatusBadge status={status || "draft"} label={phase} showIcon={false} />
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
                  <p className="text-xs text-subtle-foreground">
                    {status === "published"
                      ? "Ready to use in Courses"
                      : "Available after upcoming phase implementation"}
                  </p>
                </CardContent>
              </Card>
            </li>
          ))}
        </ol>
      </section>

      <section aria-labelledby="teaching-courses-heading" className="space-y-4">
        <h2
          id="teaching-courses-heading"
          className="text-lg font-semibold leading-6 tracking-tight text-foreground"
        >
          Your courses
        </h2>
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
      </section>
    </div>
  );
}
