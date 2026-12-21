import { apiBlobRequest, apiRequest } from "./api";
import { parseContentDispositionFilename } from "./material.service";

export function getPublishedCourses() {
  return apiRequest("/courses", {
    method: "GET",
  });
}

export function getStudentEnrollments() {
  return apiRequest("/student/enrollments", {
    method: "GET",
  });
}

export function enrollInCourse(courseId) {
  return apiRequest(`/student/courses/${courseId}/enroll`, {
    method: "POST",
  });
}

export function getStudentCourseMaterials(courseId) {
  return apiRequest(`/student/courses/${courseId}/materials`, {
    method: "GET",
  });
}

export async function downloadStudentCourseMaterial(
  courseId,
  materialId,
  fallbackFilename
) {
  const { blob, response } = await apiBlobRequest(
    `/student/courses/${courseId}/materials/${materialId}/download`,
    { method: "GET" }
  );

  const filename = parseContentDispositionFilename(
    response.headers.get("content-disposition"),
    fallbackFilename || "material"
  );

  const objectUrl = URL.createObjectURL(blob);
  try {
    const link = document.createElement("a");
    link.href = objectUrl;
    link.download = filename;
    link.rel = "noopener";
    document.body.appendChild(link);
    link.click();
    link.remove();
  } finally {
    setTimeout(() => URL.revokeObjectURL(objectUrl), 1000);
  }

  return filename;
}

export function getStudentCourseQuizzes(courseId) {
  return apiRequest(`/student/courses/${courseId}/quizzes`, {
    method: "GET",
  });
}

export function getStudentQuizDetail(quizId) {
  return apiRequest(`/student/quizzes/${quizId}`, {
    method: "GET",
  });
}

export function startOrResumeQuizAttempt(quizId) {
  return apiRequest(`/student/quizzes/${quizId}/attempts`, {
    method: "POST",
  });
}

export function getStudentQuizAttempt(quizId) {
  return apiRequest(`/student/quizzes/${quizId}/attempt`, {
    method: "GET",
  });
}

export function submitStudentQuizAttempt(quizId, answers) {
  return apiRequest(`/student/quizzes/${quizId}/attempts/submit`, {
    method: "POST",
    body: JSON.stringify({ answers }),
  });
}

export function getStudentQuizResult(quizId) {
  return apiRequest(`/student/quizzes/${quizId}/result`, {
    method: "GET",
  });
}

export function getStudentAttempts() {
  return apiRequest("/student/attempts", {
    method: "GET",
  });
}

export function getStudentProgress() {
  return apiRequest("/student/progress", {
    method: "GET",
  });
}
