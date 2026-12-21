import { useCallback, useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import {
  ArrowLeft,
  ClipboardList,
  Clock,
  Download,
  FileText,
  Lock,
  User,
} from "lucide-react";
import { EmptyState } from "@/components/shared/EmptyState";
import { ErrorState } from "@/components/shared/ErrorState";
import { PageHeader } from "@/components/shared/PageHeader";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { getCourseById } from "@/services/course.service";
import {
  downloadStudentCourseMaterial,
  getStudentCourseMaterials,
  getStudentCourseQuizzes,
} from "@/services/student.service";

function formatFileSize(bytes) {
  if (!Number.isFinite(bytes) || bytes < 0) return "—";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function formatDate(dateString) {
  if (!dateString) return "—";
  const date = new Date(dateString);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleDateString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

function formatExtensionLabel(extension) {
  if (!extension) return "FILE";
  return String(extension).replace(/^\./, "").toUpperCase();
}

export default function StudentCoursePage() {
  const { courseId } = useParams();

  const [course, setCourse] = useState(null);
  const [courseLoading, setCourseLoading] = useState(true);
  const [courseError, setCourseError] = useState(null);

  const [materials, setMaterials] = useState([]);
  const [materialsLoading, setMaterialsLoading] = useState(true);
  const [materialsError, setMaterialsError] = useState("");
  const [downloadingId, setDownloadingId] = useState(null);
  const [downloadError, setDownloadError] = useState("");

  const [quizzes, setQuizzes] = useState([]);
  const [quizzesLoading, setQuizzesLoading] = useState(true);
  const [quizzesError, setQuizzesError] = useState("");

  const [accessDenied, setAccessDenied] = useState(false);

  const loadCourseExperience = useCallback(async () => {
    setCourseLoading(true);
    setMaterialsLoading(true);
    setQuizzesLoading(true);
    setCourseError(null);
    setMaterialsError("");
    setQuizzesError("");
    setDownloadError("");
    setAccessDenied(false);

    try {
      const courseRes = await getCourseById(courseId);
      setCourse(courseRes?.data?.course || null);
    } catch (err) {
      setCourseError(err?.message || "Unable to load course details.");
      setCourseLoading(false);
      setMaterialsLoading(false);
      setQuizzesLoading(false);
      return;
    } finally {
      setCourseLoading(false);
    }

    const [matResult, quizResult] = await Promise.allSettled([
      getStudentCourseMaterials(courseId),
      getStudentCourseQuizzes(courseId),
    ]);

    if (matResult.status === "fulfilled") {
      setMaterials(matResult.value?.data?.materials || []);
    } else if (matResult.reason?.status === 403) {
      setAccessDenied(true);
    } else {
      setMaterialsError(
        matResult.reason?.message || "Unable to load course materials."
      );
    }
    setMaterialsLoading(false);

    if (quizResult.status === "fulfilled") {
      setQuizzes(quizResult.value?.data?.quizzes || []);
    } else if (quizResult.reason?.status === 403) {
      setAccessDenied(true);
    } else {
      setQuizzesError(
        quizResult.reason?.message || "Unable to load course quizzes."
      );
    }
    setQuizzesLoading(false);
  }, [courseId]);

  useEffect(() => {
    loadCourseExperience();
  }, [loadCourseExperience]);

  const handleDownload = async (material) => {
    setDownloadingId(material.id);
    setDownloadError("");
    try {
      await downloadStudentCourseMaterial(
        courseId,
        material.id,
        material.originalFilename
      );
    } catch (err) {
      setDownloadError(
        err?.message || "Unable to download this material. Please try again."
      );
    } finally {
      setDownloadingId(null);
    }
  };

  if (courseLoading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-4 w-28" />
        <div className="space-y-2">
          <Skeleton className="h-8 w-1/2" />
          <Skeleton className="h-4 w-3/4" />
        </div>
        <div className="grid gap-4">
          <Skeleton className="h-40 w-full" />
          <Skeleton className="h-40 w-full" />
        </div>
      </div>
    );
  }

  if (courseError) {
    return (
      <div className="space-y-4">
        <Button asChild variant="ghost" size="sm">
          <Link to="/student/courses">
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Back to Courses
          </Link>
        </Button>
        <ErrorState
          title="Could not load course"
          description={courseError}
          onRetry={loadCourseExperience}
        />
      </div>
    );
  }

  if (accessDenied) {
    return (
      <div className="space-y-6">
        <Button asChild variant="ghost" size="sm">
          <Link to="/student/courses">
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Back to Courses
          </Link>
        </Button>
        <EmptyState
          icon={Lock}
          title="Enrollment required"
          description="You need an active enrollment in this course to view its study materials and quizzes."
          action={
            <Button asChild>
              <Link to="/student/courses">Browse &amp; Enroll</Link>
            </Button>
          }
        />
      </div>
    );
  }

  const instructorName =
    typeof course?.instructor === "object" ? course.instructor?.name : null;

  return (
    <div className="space-y-8">
      <div className="space-y-3">
        <Button asChild variant="ghost" size="sm" className="-ml-2">
          <Link to="/student">
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Back to My Learning
          </Link>
        </Button>

        <PageHeader
          title={course?.title || "Course"}
          description={course?.description || ""}
        />

        {instructorName && (
          <p className="flex items-center gap-1.5 text-sm text-muted-foreground">
            <User className="h-4 w-4" aria-hidden="true" />
            <span>Instructor: {instructorName}</span>
          </p>
        )}
      </div>

      {/* Study Materials */}
      <section className="space-y-4" aria-labelledby="materials-heading">
        <div>
          <h2
            id="materials-heading"
            className="text-lg font-semibold tracking-tight text-foreground"
          >
            Study Materials
          </h2>
          <p className="text-sm text-muted-foreground">
            Download lecture notes and documents provided for this course.
          </p>
        </div>

        {downloadError && (
          <Alert variant="destructive">
            <AlertTitle>Download failed</AlertTitle>
            <AlertDescription>{downloadError}</AlertDescription>
          </Alert>
        )}

        {materialsLoading ? (
          <div className="space-y-3">
            <Skeleton className="h-16 w-full" />
            <Skeleton className="h-16 w-full" />
          </div>
        ) : materialsError ? (
          <ErrorState
            title="Could not load materials"
            description={materialsError}
            onRetry={loadCourseExperience}
          />
        ) : materials.length === 0 ? (
          <EmptyState
            icon={FileText}
            title="No study materials yet"
            description="Your instructor has not uploaded any documents for this course yet."
          />
        ) : (
          <Card>
            <CardContent className="divide-y divide-border p-0">
              {materials.map((material) => {
                const isDownloading = downloadingId === material.id;
                return (
                  <div
                    key={material.id}
                    className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <FileText
                          className="h-4 w-4 shrink-0 text-primary"
                          aria-hidden="true"
                        />
                        <span className="truncate text-sm font-medium text-foreground">
                          {material.originalFilename}
                        </span>
                        <Badge variant="secondary" className="text-[11px]">
                          {formatExtensionLabel(material.extension)}
                        </Badge>
                      </div>
                      <p className="text-xs text-muted-foreground">
                        {formatFileSize(material.sizeBytes)} · Uploaded{" "}
                        {formatDate(material.createdAt)}
                      </p>
                    </div>

                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => handleDownload(material)}
                      loading={isDownloading}
                      disabled={downloadingId !== null && !isDownloading}
                      className="shrink-0 self-start sm:self-center"
                    >
                      {!isDownloading && (
                        <Download className="h-4 w-4" aria-hidden="true" />
                      )}
                      {isDownloading ? "Downloading..." : "Download"}
                    </Button>
                  </div>
                );
              })}
            </CardContent>
          </Card>
        )}
      </section>

      {/* Available Quizzes */}
      <section className="space-y-4" aria-labelledby="quizzes-heading">
        <div>
          <h2
            id="quizzes-heading"
            className="text-lg font-semibold tracking-tight text-foreground"
          >
            Available Quizzes
          </h2>
          <p className="text-sm text-muted-foreground">
            Published assessments for this course.
          </p>
        </div>

        {quizzesLoading ? (
          <div className="grid gap-4 md:grid-cols-2">
            <Skeleton className="h-32 w-full" />
            <Skeleton className="h-32 w-full" />
          </div>
        ) : quizzesError ? (
          <ErrorState
            title="Could not load quizzes"
            description={quizzesError}
            onRetry={loadCourseExperience}
          />
        ) : quizzes.length === 0 ? (
          <EmptyState
            icon={ClipboardList}
            title="No quizzes published yet"
            description="When your instructor publishes a quiz for this course, it will appear here."
          />
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {quizzes.map((quiz) => (
              <Card key={quiz.id} className="flex h-full flex-col">
                <CardHeader className="space-y-1.5">
                  <CardTitle className="text-base">{quiz.title}</CardTitle>
                  <CardDescription className="flex flex-wrap items-center gap-3 text-xs">
                    <span className="inline-flex items-center gap-1">
                      <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                      {quiz.durationMinutes} min
                    </span>
                    <span>
                      {quiz.questionCount}{" "}
                      {quiz.questionCount === 1 ? "question" : "questions"}
                    </span>
                  </CardDescription>
                </CardHeader>
                <CardContent className="flex flex-1 flex-col justify-between gap-4">
                  <p className="text-sm text-muted-foreground">
                    {quiz.instructions || "No additional instructions provided."}
                  </p>
                  <div className="flex items-center justify-between gap-2">
                    <Badge variant="outline" className="text-[11px]">
                      Quiz runner coming in Phase 9
                    </Badge>
                    <Button size="sm" variant="outline" disabled>
                      Open Quiz
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
