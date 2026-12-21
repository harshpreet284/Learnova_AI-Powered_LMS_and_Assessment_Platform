import mongoose from "mongoose";

export const ATTEMPT_STATUSES = ["in_progress", "submitted", "expired"];

const attemptSnapshotQuestionSchema = new mongoose.Schema(
  {
    questionId: {
      type: String,
      required: true,
      trim: true,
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
        message: "Attempt snapshot MCQ must have exactly 4 options",
      },
    },
    correctAnswer: {
      type: String,
      required: true,
    },
  },
  { _id: false }
);

const answerRecordSchema = new mongoose.Schema(
  {
    questionId: {
      type: String,
      required: [true, "Snapshot question identifier is required"],
      trim: true,
      minlength: [1, "Question identifier cannot be empty"],
      maxlength: [100, "Question identifier cannot exceed 100 characters"],
    },
    selectedAnswer: {
      type: String,
      default: null,
      maxlength: [300, "Selected answer cannot exceed 300 characters"],
    },
  },
  { _id: false }
);

const quizAttemptSchema = new mongoose.Schema(
  {
    student: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: [true, "Student reference is required"],
      index: true,
    },
    quiz: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Quiz",
      required: [true, "Quiz reference is required"],
      index: true,
    },
    course: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Course",
      required: [true, "Course reference is required"],
      index: true,
    },
    status: {
      type: String,
      enum: {
        values: ATTEMPT_STATUSES,
        message: "Attempt status must be in_progress, submitted, or expired",
      },
      default: "in_progress",
      required: true,
    },
    startedAt: {
      type: Date,
      required: [true, "Start time is required"],
    },
    expiresAt: {
      type: Date,
      required: [true, "Expiry time is required"],
      validate: {
        validator(value) {
          if (!(value instanceof Date) || Number.isNaN(value.getTime())) {
            return false;
          }
          if (!(this.startedAt instanceof Date) || Number.isNaN(this.startedAt.getTime())) {
            return true;
          }
          return value.getTime() > this.startedAt.getTime();
        },
        message: "expiresAt must be after startedAt",
      },
    },
    submittedAt: {
      type: Date,
      default: null,
    },
    answers: {
      type: [answerRecordSchema],
      default: [],
      validate: {
        validator(items) {
          if (!Array.isArray(items)) return false;
          const ids = items.map((item) => String(item?.questionId || "").trim());
          return new Set(ids).size === ids.length;
        },
        message: "Duplicate question IDs are not allowed in answers",
      },
    },
    score: {
      type: Number,
      default: null,
      min: [0, "Score cannot be negative"],
    },
    totalQuestions: {
      type: Number,
      required: [true, "Total question count is required"],
      min: [1, "Total questions must be at least 1"],
      validate: {
        validator: Number.isInteger,
        message: "Total questions must be an integer",
      },
    },
    snapshotVersion: {
      type: Number,
      required: [true, "Snapshot version is required"],
      min: [1, "Snapshot version must be at least 1"],
      validate: {
        validator: Number.isInteger,
        message: "Snapshot version must be an integer",
      },
    },
    // Immutable per-attempt copy of the quiz snapshot captured at start time.
    // Excluded from default queries and toSafeJSON() so answers never leak.
    attemptSnapshot: {
      type: [attemptSnapshotQuestionSchema],
      default: [],
      select: false,
      immutable: true,
    },
  },
  {
    timestamps: true,
  }
);

// Enforces strictly one attempt per student per quiz even under concurrent requests.
quizAttemptSchema.index({ student: 1, quiz: 1 }, { unique: true });
quizAttemptSchema.index({ course: 1, status: 1 });

quizAttemptSchema.methods.toSafeJSON = function toSafeJSON() {
  return {
    id: String(this._id),
    quizId: String(this.quiz),
    courseId: String(this.course),
    status: this.status,
    startedAt: this.startedAt,
    expiresAt: this.expiresAt,
    submittedAt: this.submittedAt || null,
    answers: Array.isArray(this.answers)
      ? this.answers.map((ans) => ({
          questionId: ans.questionId,
          selectedAnswer: ans.selectedAnswer ?? null,
        }))
      : [],
    score: this.score ?? null,
    totalQuestions: this.totalQuestions,
    snapshotVersion: this.snapshotVersion,
  };
};

export const QuizAttempt = mongoose.model("QuizAttempt", quizAttemptSchema);
