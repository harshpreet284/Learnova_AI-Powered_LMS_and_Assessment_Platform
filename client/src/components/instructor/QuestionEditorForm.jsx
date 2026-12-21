import { useState } from "react";
import { AlertCircle, AlertTriangle } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

function normalizeOption(value) {
  return String(value || "").trim().replace(/\s+/g, " ").toLowerCase();
}

export function validateQuestionEditor(values) {
  const errors = {};
  const questionText = values.questionText.trim();
  const explanation = values.explanation.trim();
  const trimmedOptions = values.options.map((opt) => opt.trim());
  const correctAnswer = values.correctAnswer.trim();

  if (questionText.length < 10) {
    errors.questionText = "Question text must be at least 10 characters";
  } else if (questionText.length > 600) {
    errors.questionText = "Question text cannot exceed 600 characters";
  }

  if (trimmedOptions.length !== 4 || trimmedOptions.some((opt) => !opt)) {
    errors.options = "All four answer options are required";
  } else if (trimmedOptions.some((opt) => opt.length > 300)) {
    errors.options = "Each option cannot exceed 300 characters";
  } else if (new Set(trimmedOptions.map(normalizeOption)).size !== 4) {
    errors.options = "All four answer options must be distinct";
  }

  const matchingCount = trimmedOptions.filter((opt) => opt === correctAnswer).length;
  if (!correctAnswer || matchingCount !== 1) {
    errors.correctAnswer = "Correct answer must match exactly one option";
  }

  if (explanation.length < 5) {
    errors.explanation = "Explanation must be at least 5 characters";
  } else if (explanation.length > 1000) {
    errors.explanation = "Explanation cannot exceed 1000 characters";
  }

  if (!["easy", "medium", "hard"].includes(values.difficulty)) {
    errors.difficulty = "Select Easy, Medium, or Hard";
  }

  return errors;
}

export default function QuestionEditorForm({ question, onSave, onCancel }) {
  const [form, setForm] = useState({
    questionText: question.questionText || "",
    options: Array.isArray(question.options) && question.options.length === 4
      ? [...question.options]
      : ["", "", "", ""],
    correctAnswer: question.correctAnswer || "",
    explanation: question.explanation || "",
    difficulty: question.difficulty || "medium",
  });
  const [fieldErrors, setFieldErrors] = useState({});
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  const willResetToDraft = question.reviewStatus !== "draft";

  const handleOptionChange = (index, value) => {
    setForm((prev) => {
      const nextOptions = [...prev.options];
      const previousOption = nextOptions[index];
      nextOptions[index] = value;
      // Keep correctAnswer in sync if the instructor edits the currently selected option.
      const nextCorrect =
        prev.correctAnswer === previousOption ? value : prev.correctAnswer;
      return { ...prev, options: nextOptions, correctAnswer: nextCorrect };
    });
    if (fieldErrors.options || fieldErrors.correctAnswer) {
      setFieldErrors((prev) => ({
        ...prev,
        options: "",
        correctAnswer: "",
      }));
    }
    if (error) setError("");
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (saving) return;
    setError("");

    const errors = validateQuestionEditor(form);
    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      return;
    }

    setSaving(true);
    try {
      await onSave({
        questionText: form.questionText.trim(),
        options: form.options.map((opt) => opt.trim()),
        correctAnswer: form.correctAnswer.trim(),
        explanation: form.explanation.trim(),
        difficulty: form.difficulty,
      });
    } catch (err) {
      if (!err?.status) {
        setError(
          "Unable to reach the server. Please check your connection and try again."
        );
      } else {
        setError(err.message || "Unable to save question changes.");
      }
    } finally {
      setSaving(false);
    }
  };

  const baseId = `edit-q-${question.id}`;

  return (
    <Card className="border-primary/40">
      <form onSubmit={handleSubmit} noValidate>
        <CardHeader className="pb-4">
          <CardTitle className="text-base">Edit question</CardTitle>
          {willResetToDraft && (
            <Alert variant="warning" role="status" className="mt-2 py-2.5">
              <div className="flex items-start gap-2">
                <AlertTriangle
                  className="mt-0.5 h-4 w-4 shrink-0 text-warning"
                  aria-hidden="true"
                />
                <AlertDescription className="mt-0 text-xs">
                  This question is currently <strong>{question.reviewStatus}</strong>. Saving changes will reset its status to <strong>Draft</strong> so it must be reviewed again.
                </AlertDescription>
              </div>
            </Alert>
          )}
        </CardHeader>

        <CardContent className="space-y-4">
          {error && (
            <Alert variant="destructive">
              <div className="flex items-start gap-2">
                <AlertCircle
                  className="mt-0.5 h-4 w-4 shrink-0 text-destructive"
                  aria-hidden="true"
                />
                <AlertDescription className="mt-0">{error}</AlertDescription>
              </div>
            </Alert>
          )}

          <div className="space-y-1.5">
            <Label htmlFor={`${baseId}-text`}>Question text</Label>
            <textarea
              id={`${baseId}-text`}
              rows={3}
              maxLength={600}
              disabled={saving}
              value={form.questionText}
              onChange={(e) => {
                setForm((prev) => ({ ...prev, questionText: e.target.value }));
                if (fieldErrors.questionText) {
                  setFieldErrors((prev) => ({ ...prev, questionText: "" }));
                }
              }}
              aria-invalid={Boolean(fieldErrors.questionText)}
              className="flex w-full rounded-lg border border-input bg-surface px-3 py-2 text-sm text-foreground placeholder:text-subtle-foreground transition-colors focus-visible:border-ring focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/20 disabled:cursor-not-allowed disabled:bg-surface-subtle disabled:opacity-60 aria-[invalid=true]:border-destructive"
            />
            {fieldErrors.questionText && (
              <p className="text-xs text-destructive">{fieldErrors.questionText}</p>
            )}
          </div>

          <div className="space-y-2">
            <Label>Answer options (4 distinct)</Label>
            <div className="grid gap-2.5 sm:grid-cols-2">
              {form.options.map((opt, idx) => (
                <div key={idx} className="space-y-1">
                  <Label
                    htmlFor={`${baseId}-opt-${idx}`}
                    className="text-xs text-muted-foreground"
                  >
                    Option {String.fromCharCode(65 + idx)}
                  </Label>
                  <Input
                    id={`${baseId}-opt-${idx}`}
                    value={opt}
                    maxLength={300}
                    disabled={saving}
                    onChange={(e) => handleOptionChange(idx, e.target.value)}
                    aria-invalid={Boolean(fieldErrors.options)}
                  />
                </div>
              ))}
            </div>
            {fieldErrors.options && (
              <p className="text-xs text-destructive">{fieldErrors.options}</p>
            )}
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor={`${baseId}-correct`}>Correct answer</Label>
              <select
                id={`${baseId}-correct`}
                disabled={saving}
                value={form.correctAnswer}
                onChange={(e) => {
                  setForm((prev) => ({ ...prev, correctAnswer: e.target.value }));
                  if (fieldErrors.correctAnswer) {
                    setFieldErrors((prev) => ({ ...prev, correctAnswer: "" }));
                  }
                }}
                aria-invalid={Boolean(fieldErrors.correctAnswer)}
                className="flex h-10 w-full rounded-lg border border-input bg-surface px-3 py-2 text-sm text-foreground focus-visible:border-ring focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/20 disabled:cursor-not-allowed disabled:bg-surface-subtle disabled:opacity-60"
              >
                <option value="">Select the correct option</option>
                {form.options.map((opt, idx) => (
                  <option key={idx} value={opt} disabled={!opt.trim()}>
                    {String.fromCharCode(65 + idx)}: {opt || "(empty)"}
                  </option>
                ))}
              </select>
              {fieldErrors.correctAnswer && (
                <p className="text-xs text-destructive">
                  {fieldErrors.correctAnswer}
                </p>
              )}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor={`${baseId}-difficulty`}>Difficulty</Label>
              <select
                id={`${baseId}-difficulty`}
                disabled={saving}
                value={form.difficulty}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, difficulty: e.target.value }))
                }
                className="flex h-10 w-full rounded-lg border border-input bg-surface px-3 py-2 text-sm text-foreground focus-visible:border-ring focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/20 disabled:cursor-not-allowed disabled:bg-surface-subtle disabled:opacity-60"
              >
                <option value="easy">Easy</option>
                <option value="medium">Medium</option>
                <option value="hard">Hard</option>
              </select>
              {fieldErrors.difficulty && (
                <p className="text-xs text-destructive">{fieldErrors.difficulty}</p>
              )}
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor={`${baseId}-explanation`}>Explanation</Label>
            <textarea
              id={`${baseId}-explanation`}
              rows={2}
              maxLength={1000}
              disabled={saving}
              value={form.explanation}
              onChange={(e) => {
                setForm((prev) => ({ ...prev, explanation: e.target.value }));
                if (fieldErrors.explanation) {
                  setFieldErrors((prev) => ({ ...prev, explanation: "" }));
                }
              }}
              aria-invalid={Boolean(fieldErrors.explanation)}
              className="flex w-full rounded-lg border border-input bg-surface px-3 py-2 text-sm text-foreground placeholder:text-subtle-foreground transition-colors focus-visible:border-ring focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/20 disabled:cursor-not-allowed disabled:bg-surface-subtle disabled:opacity-60 aria-[invalid=true]:border-destructive"
            />
            {fieldErrors.explanation && (
              <p className="text-xs text-destructive">{fieldErrors.explanation}</p>
            )}
          </div>
        </CardContent>

        <CardFooter className="flex flex-wrap justify-end gap-2 border-t border-border pt-4">
          <Button type="button" variant="outline" size="sm" onClick={onCancel} disabled={saving}>
            Cancel
          </Button>
          <Button type="submit" size="sm" loading={saving}>
            {saving ? "Saving..." : willResetToDraft ? "Save & reset to Draft" : "Save changes"}
          </Button>
        </CardFooter>
      </form>
    </Card>
  );
}
