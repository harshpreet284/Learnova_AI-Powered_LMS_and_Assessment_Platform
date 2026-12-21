import { apiRequest } from "./api";

export function getCourseQuizzes(courseId) {
  return apiRequest(`/courses/${courseId}/quizzes`, {
    method: "GET",
  });
}

export function getInstructorQuizById(quizId) {
  return apiRequest(`/quizzes/${quizId}`, {
    method: "GET",
  });
}

export function createQuiz(courseId, payload) {
  return apiRequest(`/courses/${courseId}/quizzes`, {
    method: "POST",
    body: JSON.stringify({
      title: payload.title.trim(),
      instructions: (payload.instructions || "").trim(),
      durationMinutes: Number(payload.durationMinutes),
      questionIds: payload.questionIds || [],
    }),
  });
}

export function updateQuiz(quizId, payload) {
  return apiRequest(`/quizzes/${quizId}`, {
    method: "PATCH",
    body: JSON.stringify({
      title: payload.title.trim(),
      instructions: (payload.instructions || "").trim(),
      durationMinutes: Number(payload.durationMinutes),
      questionIds: payload.questionIds || [],
    }),
  });
}

export function publishQuiz(quizId, questionIds) {
  const options = { method: "PATCH" };
  if (Array.isArray(questionIds) && questionIds.length > 0) {
    options.body = JSON.stringify({ questionIds });
  }
  return apiRequest(`/quizzes/${quizId}/publish`, options);
}

export function unpublishQuiz(quizId) {
  return apiRequest(`/quizzes/${quizId}/unpublish`, {
    method: "PATCH",
  });
}

export function getCourseResults(courseId, { quizId } = {}) {
  const params = new URLSearchParams();
  if (quizId && quizId !== "all") {
    params.set("quizId", quizId);
  }
  const qs = params.toString();
  return apiRequest(`/courses/${courseId}/results${qs ? `?${qs}` : ""}`, {
    method: "GET",
  });
}
