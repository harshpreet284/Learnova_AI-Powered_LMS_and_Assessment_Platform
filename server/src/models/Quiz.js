import mongoose from "mongoose";

export const QUIZ_STATUSES = ["draft", "published"];

const snapshotQuestionSchema = new mongoose.Schema(
  {
    sourceQuestionId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Question",
      required: true,
    },
    questionText: {
      type: String,
      required: true,
      trim: true,
    },
    questionType: {
      type: String,
      enum: ["mcq"],
      default: "mcq",
      required: true,
    },
    options: {
      type: [String],
      required: true,
      validate: {
        validator(items) {
          return Array.isArray(items) && items.length === 4;
        },
        message: "Snapshot MCQ must have exactly 4 options",
      },
    },
    correctAnswer: {
      type: String,
      required: true,
    },
    explanation: {
      type: String,
      default: "",
    },
  },
  { _id: false }
);

const quizSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, "Quiz title is required"],
      trim: true,
      minlength: [3, "Quiz title must be at least 3 characters"],
      maxlength: [120, "Quiz title cannot exceed 120 characters"],
    },
    instructions: {
      type: String,
      trim: true,
      default: "",
      maxlength: [1000, "Quiz instructions cannot exceed 1000 characters"],
    },
    course: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Course",
      required: [true, "Course reference is required"],
      index: true,
    },
    instructor: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: [true, "Instructor reference is required"],
      index: true,
    },
    durationMinutes: {
      type: Number,
      required: [true, "Quiz duration is required"],
      min: [1, "Quiz duration must be at least 1 minute"],
      max: [180, "Quiz duration cannot exceed 180 minutes"],
      validate: {
        validator: Number.isInteger,
        message: "Quiz duration must be a whole number of minutes",
      },
    },
    questions: {
      type: [
        {
          type: mongoose.Schema.Types.ObjectId,
          ref: "Question",
          required: true,
        },
      ],
      default: [],
      validate: {
        validator(items) {
          if (!Array.isArray(items)) return false;
          const ids = items.map((item) => String(item));
          return new Set(ids).size === ids.length;
        },
        message: "Quiz cannot contain duplicate question references",
      },
    },
    status: {
      type: String,
      enum: {
        values: QUIZ_STATUSES,
        message: "Quiz status must be either draft or published",
      },
      default: "draft",
      required: true,
      index: true,
    },
    publishedAt: {
      type: Date,
      default: null,
    },
    snapshotQuestions: {
      type: [snapshotQuestionSchema],
      default: [],
      select: false,
    },
    snapshotVersion: {
      type: Number,
      default: 0,
      min: 0,
    },
  },
  {
    timestamps: true,
  }
);

quizSchema.index({ course: 1, status: 1, createdAt: -1 });
quizSchema.index({ instructor: 1, course: 1 });

quizSchema.methods.toSafeJSON = function toSafeJSON() {
  const courseId =
    this.course && typeof this.course === "object" && "_id" in this.course
      ? String(this.course._id)
      : String(this.course);

  const questionIds = Array.isArray(this.questions)
    ? this.questions.map((q) =>
        q && typeof q === "object" && "_id" in q ? String(q._id) : String(q)
      )
    : [];

  return {
    id: String(this._id),
    courseId,
    title: this.title,
    instructions: this.instructions || "",
    durationMinutes: this.durationMinutes,
    questionIds,
    status: this.status,
    publishedAt: this.publishedAt || null,
    snapshotVersion: this.snapshotVersion || 0,
    createdAt: this.createdAt,
    updatedAt: this.updatedAt,
  };
};

export const Quiz = mongoose.model("Quiz", quizSchema);
