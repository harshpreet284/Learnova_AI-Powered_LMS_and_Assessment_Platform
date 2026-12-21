import mongoose from "mongoose";
import { Course } from "../models/Course.js";
import { AppError } from "../utils/appError.js";

function assertValidCourseId(courseId) {
  if (!mongoose.isValidObjectId(courseId)) {
    throw new AppError("Invalid course ID", 400);
  }
}

function isCourseOwner(course, userId) {
  const ownerId =
    course.instructor &&
    typeof course.instructor === "object" &&
    "_id" in course.instructor
      ? course.instructor._id
      : course.instructor;

  return String(ownerId) === String(userId);
}

async function getOwnedCourseOrThrow(courseId, userId) {
  assertValidCourseId(courseId);

  const course = await Course.findById(courseId);
  if (!course) {
    throw new AppError("Course not found", 404);
  }

  if (!isCourseOwner(course, userId)) {
    throw new AppError(
      "Forbidden: you do not have permission to manage this course",
      403
    );
  }

  return course;
}

export async function createCourse(req, res) {
  const { title, description } = req.validatedBody;

  const course = await Course.create({
    title,
    description,
    instructor: req.user.id,
    published: false,
  });

  await course.populate("instructor", "name");

  res.status(201).json({
    success: true,
    message: "Course created successfully",
    data: {
      course: course.toSafeJSON(),
    },
  });
}

export async function listPublishedCourses(_req, res) {
  const courses = await Course.find({ published: true })
    .populate("instructor", "name")
    .sort({ createdAt: -1 });

  res.status(200).json({
    success: true,
    message: "Published courses retrieved successfully",
    data: {
      courses: courses.map((course) => course.toSafeJSON()),
    },
  });
}

export async function listTeachingCourses(req, res) {
  const courses = await Course.find({ instructor: req.user.id })
    .populate("instructor", "name")
    .sort({ createdAt: -1 });

  res.status(200).json({
    success: true,
    message: "Instructor courses retrieved successfully",
    data: {
      courses: courses.map((course) => course.toSafeJSON()),
    },
  });
}

export async function getCourseById(req, res) {
  const { courseId } = req.params;
  assertValidCourseId(courseId);

  const course = await Course.findById(courseId).populate("instructor", "name");
  if (!course) {
    throw new AppError("Course not found", 404);
  }

  if (
    !course.published &&
    !(req.user.role === "instructor" && isCourseOwner(course, req.user.id))
  ) {
    throw new AppError(
      "Forbidden: you do not have permission to view this course",
      403
    );
  }

  res.status(200).json({
    success: true,
    message: "Course retrieved successfully",
    data: {
      course: course.toSafeJSON(),
    },
  });
}

export async function updateCourse(req, res) {
  const { courseId } = req.params;
  const course = await getOwnedCourseOrThrow(courseId, req.user.id);

  const { title, description } = req.validatedBody;
  if (title !== undefined) {
    course.title = title;
  }
  if (description !== undefined) {
    course.description = description;
  }

  await course.save();
  await course.populate("instructor", "name");

  res.status(200).json({
    success: true,
    message: "Course updated successfully",
    data: {
      course: course.toSafeJSON(),
    },
  });
}

export async function publishCourse(req, res) {
  const { courseId } = req.params;
  const course = await getOwnedCourseOrThrow(courseId, req.user.id);

  course.published = req.validatedBody.published;
  await course.save();
  await course.populate("instructor", "name");

  res.status(200).json({
    success: true,
    message: course.published
      ? "Course published successfully"
      : "Course unpublished successfully",
    data: {
      course: course.toSafeJSON(),
    },
  });
}
