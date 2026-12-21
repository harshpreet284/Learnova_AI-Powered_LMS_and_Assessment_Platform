import { apiRequest } from "./api";

export function buildQuestionQueryString({ reviewStatus, materialId } = {}) {
  const params = new URLSearchParams();
  if (reviewStatus && reviewStatus !== "all") {
    params.set("reviewStatus", reviewStatus);
  }
  if (materialId && materialId !== "all") {
    params.set("materialId", materialId);
  }
  const qs = params.toString();
  return qs ? `?${qs}` : "";
}

export function getCourseQuestions(courseId, filters = {}) {
  const query = buildQuestionQueryString(filters);
  return apiRequest(`/courses/${courseId}/questions${query}`, {
    method: "GET",
  });
}

export function updateQuestion(courseId, questionId, payload) {
  return apiRequest(`/courses/${courseId}/questions/${questionId}`, {
    method: "PUT",
    body: JSON.stringify({
      questionText: payload.questionText,
      options: payload.options,
      correctAnswer: payload.correctAnswer,
      explanation: payload.explanation,
      difficulty: payload.difficulty,
    }),
  });
}

export function approveQuestion(courseId, questionId) {
  return apiRequest(`/courses/${courseId}/questions/${questionId}/approve`, {
    method: "PATCH",
  });
}

export function generateQuestions(courseId, materialId, { count, difficulty }) {
  return apiRequest(
    `/courses/${courseId}/materials/${materialId}/generate-questions`,
    {
      method: "POST",
      body: JSON.stringify({
        count: Number(count),
        difficulty,
      }),
    }
  );
}

export function rejectQuestion(courseId, questionId) {
  return apiRequest(`/courses/${courseId}/questions/${questionId}/reject`, {
    method: "PATCH",
  });
}
