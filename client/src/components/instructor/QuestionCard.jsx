import { useState } from "react";
import { Check, CheckCircle2, FileText, Pencil, XCircle } from "lucide-react";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardFooter, CardHeader } from "@/components/ui/card";
import { cn } from "@/lib/utils";

const DIFFICULTY_LABELS = {
  easy: "Easy",
  medium: "Medium",
  hard: "Hard",
};

export default function QuestionCard({
  question,
  materialName,
  actionPendingId,
  onEdit,
  onApprove,
  onReject,
}) {
  const [confirmReject, setConfirmReject] = useState(false);
  const isDraft = question.reviewStatus === "draft";
  const isBusy = actionPendingId === question.id;

  return (
    <Card>
      <CardHeader className="pb-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <StatusBadge status={question.reviewStatus} />
            <Badge variant="outline" className="capitalize">
              {DIFFICULTY_LABELS[question.difficulty] || question.difficulty}
            </Badge>
            {materialName && (
              <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
                <FileText className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span className="max-w-[200px] truncate">{materialName}</span>
              </span>
            )}
          </div>
        </div>
        <h3 className="mt-2 text-base font-medium leading-6 text-foreground">
          {question.questionText}
        </h3>
      </CardHeader>

      <CardContent className="space-y-4 pb-4">
        <ul className="grid gap-2 sm:grid-cols-2" aria-label="Answer options">
          {question.options.map((option, idx) => {
            const isCorrect = option === question.correctAnswer;
            return (
              <li
                key={idx}
                className={cn(
                  "flex items-start justify-between gap-2 rounded-lg border px-3 py-2 text-sm",
                  isCorrect
                    ? "border-success-border bg-success-subtle text-foreground"
                    : "border-border bg-background text-muted-foreground"
                )}
              >
                <span className="flex items-start gap-2">
                  <span className="font-semibold text-subtle-foreground">
                    {String.fromCharCode(65 + idx)}.
                  </span>
                  <span>{option}</span>
                </span>
                {isCorrect && (
                  <span className="inline-flex shrink-0 items-center gap-1 text-xs font-medium text-success">
                    <Check className="h-3.5 w-3.5" aria-hidden="true" />
                    Correct
                  </span>
                )}
              </li>
            );
          })}
        </ul>

        <div className="rounded-lg bg-surface-subtle px-3.5 py-2.5 text-sm">
          <span className="font-medium text-foreground">Explanation: </span>
          <span className="text-muted-foreground">{question.explanation}</span>
        </div>
      </CardContent>

      <CardFooter className="flex flex-wrap items-center justify-between gap-2 border-t border-border pt-4">
        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={isBusy}
            onClick={() => onEdit(question)}
          >
            <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
            Edit
          </Button>
          {!isDraft && (
            <span className="text-xs text-subtle-foreground">
              Editing resets status to Draft for re-review
            </span>
          )}
        </div>

        {isDraft && (
          <div className="flex flex-wrap items-center gap-2">
            {confirmReject ? (
              <>
                <Button
                  type="button"
                  variant="destructive"
                  size="sm"
                  loading={isBusy}
                  onClick={async () => {
                    await onReject(question);
                    setConfirmReject(false);
                  }}
                >
                  Confirm reject
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  disabled={isBusy}
                  onClick={() => setConfirmReject(false)}
                >
                  Cancel
                </Button>
              </>
            ) : (
              <>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  disabled={isBusy}
                  onClick={() => setConfirmReject(true)}
                  className="text-destructive hover:bg-destructive-subtle hover:text-destructive"
                >
                  <XCircle className="h-3.5 w-3.5" aria-hidden="true" />
                  Reject
                </Button>
                <Button
                  type="button"
                  size="sm"
                  loading={isBusy}
                  onClick={() => onApprove(question)}
                >
                  {!isBusy && (
                    <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                  )}
                  Approve
                </Button>
              </>
            )}
          </div>
        )}
      </CardFooter>
    </Card>
  );
}
