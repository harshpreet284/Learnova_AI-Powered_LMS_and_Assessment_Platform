import { useState } from "react";
import { AlertCircle } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";

export default function QuizForm({
  initialQuiz = null,
  approvedQuestions = [],
  submitting = false,
  onSubmit,
  onCancel,
}) {
  const [title, setTitle] = useState(initialQuiz?.title || "");
  const [instructions, setInstructions] = useState(
    initialQuiz?.instructions || ""
  );
  const [durationMinutes, setDurationMinutes] = useState(
    initialQuiz?.durationMinutes ? String(initialQuiz.durationMinutes) : "20"
  );
  const [selectedIds, setSelectedIds] = useState(
    () => new Set(initialQuiz?.questionIds || [])
  );
  const [formError, setFormError] = useState("");
  const [fieldErrors, setFieldErrors] = useState({});

  const toggleQuestion = (questionId) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(questionId)) {
        next.delete(questionId);
      } else {
        next.add(questionId);
      }
      return next;
    });
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setFormError("");
    const errors = {};

    const trimmedTitle = title.trim();
    const trimmedInstructions = instructions.trim();
    const durationNum = Number(durationMinutes);

    if (trimmedTitle.length < 3 || trimmedTitle.length > 120) {
      errors.title = "Quiz title must be between 3 and 120 characters.";
    }
    if (trimmedInstructions.length > 1000) {
      errors.instructions = "Instructions cannot exceed 1000 characters.";
    }
    if (
      !Number.isInteger(durationNum) ||
      durationNum < 1 ||
      durationNum > 180
    ) {
      errors.durationMinutes =
        "Duration must be a whole number between 1 and 180 minutes.";
    }

    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      return;
    }

    setFieldErrors({});
    try {
      await onSubmit({
        title: trimmedTitle,
        instructions: trimmedInstructions,
        durationMinutes: durationNum,
        questionIds: Array.from(selectedIds),
      });
    } catch (err) {
      setFormError(
        err?.message || "Unable to save quiz. Please check your input."
      );
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-5" noValidate>
      {formError && (
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" aria-hidden="true" />
          <AlertDescription>{formError}</AlertDescription>
        </Alert>
      )}

      <div className="grid gap-4 sm:grid-cols-[1fr_180px]">
        <div className="space-y-1.5">
          <Label htmlFor="quiz-title">Quiz title</Label>
          <Input
            id="quiz-title"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g. Chapter 1 Assessment"
            maxLength={120}
            aria-invalid={Boolean(fieldErrors.title)}
            disabled={submitting}
          />
          {fieldErrors.title && (
            <p className="text-xs text-destructive">{fieldErrors.title}</p>
          )}
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="quiz-duration">Duration (minutes)</Label>
          <Input
            id="quiz-duration"
            type="number"
            min={1}
            max={180}
            step={1}
            value={durationMinutes}
            onChange={(e) => setDurationMinutes(e.target.value)}
            aria-invalid={Boolean(fieldErrors.durationMinutes)}
            disabled={submitting}
          />
          {fieldErrors.durationMinutes && (
            <p className="text-xs text-destructive">
              {fieldErrors.durationMinutes}
            </p>
          )}
        </div>
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="quiz-instructions">Instructions (optional)</Label>
        <textarea
          id="quiz-instructions"
          rows={3}
          maxLength={1000}
          value={instructions}
          onChange={(e) => setInstructions(e.target.value)}
          placeholder="Optional guidance displayed to students before they start."
          disabled={submitting}
          className={cn(
            "flex w-full rounded-md border border-input bg-surface px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50",
            fieldErrors.instructions && "border-destructive"
          )}
        />
        {fieldErrors.instructions && (
          <p className="text-xs text-destructive">{fieldErrors.instructions}</p>
        )}
      </div>

      <div className="space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <Label>Approved questions ({selectedIds.size} selected)</Label>
          <span className="text-xs text-muted-foreground">
            {approvedQuestions.length} approved available
          </span>
        </div>

        {approvedQuestions.length === 0 ? (
          <div className="rounded-lg border border-dashed border-border bg-surface-subtle p-4 text-sm text-muted-foreground">
            No approved questions exist for this course yet. You can save this
            as a draft now and approve questions before publishing.
          </div>
        ) : (
          <div className="max-h-72 space-y-2 overflow-y-auto rounded-lg border border-border bg-surface-subtle/50 p-3">
            {approvedQuestions.map((question) => {
              const checked = selectedIds.has(question.id);
              const checkboxId = `quiz-q-${question.id}`;
              return (
                <label
                  key={question.id}
                  htmlFor={checkboxId}
                  className={cn(
                    "flex cursor-pointer items-start gap-3 rounded-md border p-3 text-sm transition-colors",
                    checked
                      ? "border-primary bg-primary-subtle/50"
                      : "border-border bg-surface hover:bg-surface-subtle"
                  )}
                >
                  <input
                    id={checkboxId}
                    type="checkbox"
                    checked={checked}
                    onChange={() => toggleQuestion(question.id)}
                    disabled={submitting}
                    className="mt-0.5 h-4 w-4 accent-primary"
                  />
                  <div className="min-w-0 flex-1 space-y-1">
                    <p className="leading-snug text-foreground">
                      {question.questionText}
                    </p>
                    <Badge variant="secondary" className="text-[11px] capitalize">
                      {question.difficulty}
                    </Badge>
                  </div>
                </label>
              );
            })}
          </div>
        )}
      </div>

      <div className="flex flex-wrap justify-end gap-2 border-t border-border pt-4">
        <Button
          type="button"
          variant="outline"
          onClick={onCancel}
          disabled={submitting}
        >
          Cancel
        </Button>
        <Button type="submit" loading={submitting} disabled={submitting}>
          {submitting
            ? "Saving..."
            : initialQuiz
              ? "Save Changes"
              : "Create Draft Quiz"}
        </Button>
      </div>
    </form>
  );
}
