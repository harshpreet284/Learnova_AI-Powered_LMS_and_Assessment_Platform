import mongoose from "mongoose";

export const ENROLLMENT_STATUSES = ["active", "completed"];

const enrollmentSchema = new mongoose.Schema(
  {
    student: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: [true, "Student reference is required"],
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
        values: ENROLLMENT_STATUSES,
        message: "Enrollment status must be either active or completed",
      },
      default: "active",
      required: true,
    },
    enrolledAt: {
      type: Date,
      default: Date.now,
      required: [true, "Enrollment timestamp is required"],
    },
    completedAt: {
      type: Date,
      default: null,
      validate: {
        validator(value) {
          if (this.status === "active") {
            return value === null || value === undefined;
          }
          if (this.status === "completed") {
            if (!(value instanceof Date) || Number.isNaN(value.getTime())) {
              return false;
            }
            if (
              this.enrolledAt instanceof Date &&
              !Number.isNaN(this.enrolledAt.getTime())
            ) {
              return value.getTime() >= this.enrolledAt.getTime();
            }
            return true;
          }
          return true;
        },
        message:
          "completedAt must be null when active, and a valid date on or after enrolledAt when completed",
      },
    },
  },
  {
    timestamps: true,
  }
);

// Strictly prevents duplicate student-course enrollments even under concurrency.
enrollmentSchema.index({ student: 1, course: 1 }, { unique: true });

// Supports fast student enrollment listings and course roster queries.
enrollmentSchema.index({ student: 1, enrolledAt: -1 });
enrollmentSchema.index({ course: 1, status: 1, enrolledAt: -1 });

enrollmentSchema.methods.toSafeJSON = function toSafeJSON() {
  const isPopulatedStudent =
    this.student && typeof this.student === "object" && "_id" in this.student;
  const isPopulatedCourse =
    this.course && typeof this.course === "object" && "_id" in this.course;

  return {
    id: String(this._id),
    studentId: isPopulatedStudent
      ? String(this.student._id)
      : String(this.student),
    courseId: isPopulatedCourse
      ? String(this.course._id)
      : String(this.course),
    status: this.status,
    enrolledAt: this.enrolledAt,
    completedAt: this.completedAt || null,
    createdAt: this.createdAt,
    updatedAt: this.updatedAt,
  };
};

export const Enrollment = mongoose.model("Enrollment", enrollmentSchema);
