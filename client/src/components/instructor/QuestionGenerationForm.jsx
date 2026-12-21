import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { AlertCircle, ArrowRight, CheckCircle2, Sparkles } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { generateQuestions } from "@/services/question.service";

export function isMaterialEligible(material) {
  return Boolean(material && material.extractionStatus === "processed");
}

function getUnavailableSuffix(material) {
  if (material.extractionStatus === "processing") return " — Processing";
  if (material.extractionStatus === "pending") return " — Pending extraction";
  if (material.extractionStatus === "failed") {
    return material.extension === ".doc"
      ? " — Unsupported (.doc)"
      : " — Extraction failed";
  }
  return " — Unavailable";
}

export function validateGenerationInput({
  materialId,
  count,
  difficulty,
  materials = [],
}) {
  const errors = {};
  const selected = materials.find((m) => m.id === materialId);

  if (!materialId || !selected) {
    errors.materialId = "Select an eligible course material.";
  } else if (!isMaterialEligible(selected)) {
    errors.materialId =
      "Only materials with successfully extracted text can be used.";
  }

  const parsedCount = Number(count);
  if (
    count === "" ||
    count === null ||
    !Number.isInteger(parsedCount) ||
    parsedCount < 1 ||
    parsedCount > 20
  ) {
    errors.count = "Choose a whole number between 1 and 20.";
  }

  if (!["easy", "medium", "hard"].includes(difficulty)) {
    errors.difficulty = "Select Easy, Medium, or Hard.";
  }

  return errors;
}

function getSafeGenerationError(err) {
  if (!err?.status) {
    return "Unable to reach the server. Please check your connection and try again.";
  }
  if (err.status === 401) {
    return "Your session has expired. Please sign in again.";
  }
  if (err.status === 403) {
    return "You do not have permission to generate questions from this material.";
  }
  if (err.status === 404) {
    return "The selected course or material could not be found.";
  }
  if (err.status === 429) {
    return "AI service rate limit reached. Please wait a moment and try again.";
  }
  if (err.status === 503) {
    return "AI question generation is not configured on the server yet.";
  }
  if (err.status === 504) {
    return "AI generation timed out before completing. No questions were saved.";
  }
  if (err.status === 502) {
    return (
      err.message ||
      "The AI service returned an invalid response. No questions were saved."
    );
  }
  return err.message || "Unable to generate questions. No questions were saved.";
}

export default function QuestionGenerationForm({ courseId, materials = [] }) {
  const eligibleMaterials = useMemo(
    () => materials.filter(isMaterialEligible),
    [materials]
  );

  const [materialId, setMaterialId] = useState("");
  const [count, setCount] = useState("5");
  const [difficulty, setDifficulty] = useState("medium");
  const [fieldErrors, setFieldErrors] = useState({});
  const [error, setError] = useState("");
  const [successInfo, setSuccessInfo] = useState(null);
  const [generating, setGenerating] = useState(false);

  // Keep selected material valid if materials refresh (e.g., upload/delete).
  useEffect(() => {
    const stillEligible = eligibleMaterials.some((m) => m.id === materialId);
    if (!stillEligible) {
      setMaterialId(eligibleMaterials[0]?.id || "");
    }
  }, [eligibleMaterials, materialId]);

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (generating) return;
    setError("");
    setSuccessInfo(null);

    const errors = validateGenerationInput({
      materialId,
      count,
      difficulty,
      materials,
    });
    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      return;
    }

    setFieldErrors({});
    setGenerating(true);
    try {
      const response = await generateQuestions(courseId, materialId, {
        count: Number(count),
        difficulty,
      });
      const generatedCount =
        response.data?.count ?? response.data?.questions?.length ?? Number(count);
      setSuccessInfo({
        count: generatedCount,
        difficulty,
      });
    } catch (err) {
      setError(getSafeGenerationError(err));
    } finally {
      setGenerating(false);
    }
  };

  const hasMaterials = materials.length > 0;
  const hasEligible = eligibleMaterials.length > 0;

  return (
    <Card>
      <CardHeader className="pb-4">
        <CardTitle className="flex items-center gap-2 text-base">
          <Sparkles className="h-4 w-4 text-primary" aria-hidden="true" />
          Generate draft questions with AI
        </CardTitle>
        <CardDescription>
          Create multiple-choice question drafts from an extracted PDF or DOCX material. Generated questions are saved as <strong>Draft</strong> and require your review and approval before they can be published in quizzes.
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

        {successInfo && (
          <Alert variant="success">
            <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-start gap-2.5">
                <CheckCircle2
                  className="mt-0.5 h-4 w-4 shrink-0 text-success"
                  aria-hidden="true"
                />
                <AlertDescription className="mt-0">
                  Generated <strong>{successInfo.count}</strong> {successInfo.difficulty}{" "}
                  {successInfo.count === 1 ? "question" : "questions"} as{" "}
                  <strong>Draft</strong>. Review and approve them before publishing.
                </AlertDescription>
              </div>
              <Link
                to={`/instructor/courses/${courseId}/questions`}
                className="inline-flex h-8 shrink-0 items-center justify-center gap-1.5 rounded-lg border border-success-border bg-surface px-3 text-xs font-medium text-success transition-colors hover:bg-success-subtle focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                Review Questions
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </div>
          </Alert>
        )}

        {!hasEligible && (
          <p className="rounded-lg bg-surface-subtle px-3.5 py-2.5 text-xs leading-5 text-muted-foreground">
            {hasMaterials
              ? "None of the uploaded materials have successfully extracted text yet. Upload a readable PDF or DOCX document to generate questions."
              : "Upload and extract a readable PDF or DOCX document first to enable AI question generation."}
          </p>
        )}

        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          <div className="grid gap-3 md:grid-cols-12 md:items-end">
            <div className="space-y-1.5 md:col-span-6">
              <Label htmlFor="gen-material-select">Source material</Label>
              <select
                id="gen-material-select"
                value={materialId}
                disabled={generating || !hasEligible}
                onChange={(e) => {
                  setMaterialId(e.target.value);
                  if (fieldErrors.materialId) {
                    setFieldErrors((prev) => ({ ...prev, materialId: "" }));
                  }
                }}
                aria-invalid={Boolean(fieldErrors.materialId)}
                className="flex h-10 w-full rounded-lg border border-input bg-surface px-3 py-2 text-sm text-foreground focus-visible:border-ring focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/20 disabled:cursor-not-allowed disabled:bg-surface-subtle disabled:opacity-60"
              >
                {!hasEligible && (
                  <option value="">No eligible materials available</option>
                )}
                {materials.map((mat) => {
                  const eligible = isMaterialEligible(mat);
                  return (
                    <option
                      key={mat.id}
                      value={eligible ? mat.id : ""}
                      disabled={!eligible}
                    >
                      {mat.originalFilename}
                      {eligible ? "" : getUnavailableSuffix(mat)}
                    </option>
                  );
                })}
              </select>
              {fieldErrors.materialId && (
                <p className="text-xs text-destructive">
                  {fieldErrors.materialId}
                </p>
              )}
            </div>

            <div className="space-y-1.5 md:col-span-2">
              <Label htmlFor="gen-question-count">Count (1–20)</Label>
              <Input
                id="gen-question-count"
                type="number"
                min={1}
                max={20}
                step={1}
                value={count}
                disabled={generating || !hasEligible}
                onChange={(e) => {
                  setCount(e.target.value);
                  if (fieldErrors.count) {
                    setFieldErrors((prev) => ({ ...prev, count: "" }));
                  }
                }}
                aria-invalid={Boolean(fieldErrors.count)}
              />
              {fieldErrors.count && (
                <p className="text-xs text-destructive">{fieldErrors.count}</p>
              )}
            </div>

            <div className="space-y-1.5 md:col-span-2">
              <Label htmlFor="gen-difficulty-select">Difficulty</Label>
              <select
                id="gen-difficulty-select"
                value={difficulty}
                disabled={generating || !hasEligible}
                onChange={(e) => {
                  setDifficulty(e.target.value);
                  if (fieldErrors.difficulty) {
                    setFieldErrors((prev) => ({ ...prev, difficulty: "" }));
                  }
                }}
                aria-invalid={Boolean(fieldErrors.difficulty)}
                className="flex h-10 w-full rounded-lg border border-input bg-surface px-3 py-2 text-sm text-foreground focus-visible:border-ring focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/20 disabled:cursor-not-allowed disabled:bg-surface-subtle disabled:opacity-60"
              >
                <option value="easy">Easy</option>
                <option value="medium">Medium</option>
                <option value="hard">Hard</option>
              </select>
              {fieldErrors.difficulty && (
                <p className="text-xs text-destructive">
                  {fieldErrors.difficulty}
                </p>
              )}
            </div>

            <div className="md:col-span-2">
              <Button
                type="submit"
                loading={generating}
                disabled={!hasEligible}
                className="w-full"
              >
                {!generating && (
                  <Sparkles className="h-4 w-4" aria-hidden="true" />
                )}
                {generating ? "Generating..." : "Generate"}
              </Button>
            </div>
          </div>

          {generating && (
            <p
              role="status"
              aria-live="polite"
              className="text-xs text-muted-foreground"
            >
              Generating draft questions from the selected document. This may take a few seconds—please do not close this page.
            </p>
          )}
        </form>
      </CardContent>
    </Card>
  );
}
