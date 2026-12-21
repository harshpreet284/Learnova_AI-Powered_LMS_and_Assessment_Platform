/**
 * Explicit allowlist serializers for student-facing quiz responses.
 * Never spread raw Mongoose documents or remove fields after the fact.
 */

export function serializeStudentQuizSummary(quiz) {
  const questionCount = Array.isArray(quiz.snapshotQuestions)
    ? quiz.snapshotQuestions.length
    : Array.isArray(quiz.questions)
      ? quiz.questions.length
      : 0;

  return {
    id: String(quiz._id),
    courseId: String(quiz.course),
    title: quiz.title,
    instructions: quiz.instructions || "",
    durationMinutes: quiz.durationMinutes,
    publishedAt: quiz.publishedAt || null,
    questionCount,
  };
}

export function serializeStudentQuizDetail(quiz) {
  const snapshot = Array.isArray(quiz.snapshotQuestions)
    ? quiz.snapshotQuestions
    : [];

  const questions = snapshot.map((item, index) => ({
    questionId: `q-${quiz.snapshotVersion || 1}-${index + 1}`,
    questionText: item.questionText,
    questionType: item.questionType,
    options: Array.isArray(item.options) ? [...item.options] : [],
  }));

  return {
    id: String(quiz._id),
    courseId: String(quiz.course),
    title: quiz.title,
    instructions: quiz.instructions || "",
    durationMinutes: quiz.durationMinutes,
    publishedAt: quiz.publishedAt || null,
    questionCount: questions.length,
    questions,
  };
}
