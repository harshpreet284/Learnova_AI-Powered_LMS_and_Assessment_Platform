import mongoose from "mongoose";

export const QUESTION_TYPES = ["mcq"];
export const QUESTION_DIFFICULTIES = ["easy", "medium", "hard"];
export const QUESTION_REVIEW_STATUSES = ["draft", "approved", "rejected"];

function normalizeOption(value) {
  return String(value || "")
    .trim()
    .replace(/\s+/g, " ")
    .toLowerCase();
}

const questionSchema = new mongoose.Schema(
  {
    course: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Course",
      required: [true, "Course reference is required"],
      index: true,
    },
    material: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Material",
      required: [true, "Source material reference is required"],
      index: true,
    },
    instructor: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: [true, "Instructor reference is required"],
      index: true,
    },
    questionText: {
      type: String,
      required: [true, "Question text is required"],
      trim: true,
      minlength: [10, "Question text must be at least 10 characters"],
      maxlength: [600, "Question text cannot exceed 600 characters"],
    },
    questionType: {
      type: String,
      enum: {
        values: QUESTION_TYPES,
        message: "Only MCQ questions are supported",
      },
      default: "mcq",
      required: true,
    },
    options: {
      type: [
        {
          type: String,
          required: true,
          trim: true,
          minlength: [1, "Option cannot be empty"],
          maxlength: [300, "Option cannot exceed 300 characters"],
        },
      ],
      required: [true, "Four answer options are required"],
      validate: [
        {
          validator(options) {
            return Array.isArray(options) && options.length === 4;
          },
          message: "MCQ questions must have exactly 4 options",
        },
        {
          validator(options) {
            if (!Array.isArray(options)) return false;
            const normalized = options.map(normalizeOption);
            return new Set(normalized).size === options.length;
          },
          message: "MCQ options must be distinct",
        },
      ],
    },
    correctAnswer: {
      type: String,
      required: [true, "Correct answer is required"],
      trim: true,
      maxlength: [300, "Correct answer cannot exceed 300 characters"],
      validate: {
        validator(answer) {
          return (
            Array.isArray(this.options) &&
            this.options.map((opt) => String(opt).trim()).includes(String(answer).trim())
          );
        },
        message: "Correct answer must exactly match one of the four options",
      },
    },
    explanation: {
      type: String,
      required: [true, "Explanation is required"],
      trim: true,
      minlength: [5, "Explanation must be at least 5 characters"],
      maxlength: [1000, "Explanation cannot exceed 1000 characters"],
    },
    difficulty: {
      type: String,
      enum: {
        values: QUESTION_DIFFICULTIES,
        message: "Difficulty must be easy, medium, or hard",
      },
      required: [true, "Difficulty is required"],
    },
    reviewStatus: {
      type: String,
      enum: {
        values: QUESTION_REVIEW_STATUSES,
        message: "Review status must be draft, approved, or rejected",
      },
      default: "draft",
      required: true,
      index: true,
    },
    generatedByAI: {
      type: Boolean,
      default: true,
      required: true,
    },
    generationMetadata: {
      source: {
        type: String,
        default: "gemini",
      },
      model: {
        type: String,
        default: "",
        maxlength: 120,
      },
      generatedAt: {
        type: Date,
        default: Date.now,
      },
    },
  },
  {
    timestamps: true,
  }
);

questionSchema.index({ course: 1, reviewStatus: 1, createdAt: -1 });
questionSchema.index({ material: 1, createdAt: -1 });
questionSchema.index({ instructor: 1, course: 1 });

questionSchema.methods.toSafeJSON = function toSafeJSON() {
  return {
    id: String(this._id),
    courseId: String(this.course),
    materialId: String(this.material),
    questionText: this.questionText,
    questionType: this.questionType,
    options: [...this.options],
    correctAnswer: this.correctAnswer,
    explanation: this.explanation,
    difficulty: this.difficulty,
    reviewStatus: this.reviewStatus,
    generatedByAI: Boolean(this.generatedByAI),
    createdAt: this.createdAt,
    updatedAt: this.updatedAt,
  };
};

export const Question = mongoose.model("Question", questionSchema);
