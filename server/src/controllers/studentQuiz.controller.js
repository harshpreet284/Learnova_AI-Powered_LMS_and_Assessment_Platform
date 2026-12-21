import mongoose from "mongoose";
import { assertActiveEnrollment } from "../middleware/requireEnrollment.js";
import { Course } from "../models/Course.js";
import { Quiz } from "../models/Quiz.js";
import { AppError } from "../utils/appError.js";
import {
  serializeStudentQuizDetail,
  serializeStudentQuizSummary,
} from "../utils/quiz.serializers.js";

export async function listPublishedCourseQuizzes(req, res) {
  const { courseId } = req.params;

  if (!mongoose.isValidObjectId(courseId)) {
    throw new AppError("Invalid course ID", 400);
  }

  const course = await Course.findOne({ _id: courseId, published: true }).select(
    "_id"
  );
  if (!course) {
    throw new AppError("Course not found", 404);
  }

  await assertActiveEnrollment(req.user.id, course._id);

  const quizzes = await Quiz.find({
    course: course._id,
    status: "published",
  })
    .select("+snapshotQuestions")
    .sort({ publishedAt: -1, createdAt: -1 });

  return res.status(200).json({
    success: true,
    message: "Published quizzes retrieved successfully.",
    data: {
      quizzes: quizzes.map(serializeStudentQuizSummary),
    },
  });
}

export async function getPublishedQuizForStudent(req, res) {
  const { quizId } = req.params;

  if (!mongoose.isValidObjectId(quizId)) {
    throw new AppError("Invalid quiz ID", 400);
  }

  const quiz = await Quiz.findOne({
    _id: quizId,
    status: "published",
  }).select("+snapshotQuestions");

  if (!quiz) {
    throw new AppError("Quiz not found", 404);
  }

  const course = await Course.findOne({
    _id: quiz.course,
    published: true,
  }).select("_id");

  if (!course) {
    throw new AppError("Quiz not found", 404);
  }

  await assertActiveEnrollment(req.user.id, course._id);

  return res.status(200).json({
    success: true,
    message: "Quiz retrieved successfully.",
    data: {
      quiz: serializeStudentQuizDetail(quiz),
    },
  });
}
