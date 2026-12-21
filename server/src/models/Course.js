import mongoose from "mongoose";

const courseSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, "Course title is required"],
      trim: true,
      minlength: [3, "Course title must be at least 3 characters"],
      maxlength: [120, "Course title cannot exceed 120 characters"],
    },
    description: {
      type: String,
      required: [true, "Course description is required"],
      trim: true,
      minlength: [10, "Course description must be at least 10 characters"],
      maxlength: [2000, "Course description cannot exceed 2000 characters"],
    },
    instructor: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: [true, "Instructor reference is required"],
      index: true,
    },
    published: {
      type: Boolean,
      default: false,
      index: true,
    },
  },
  {
    timestamps: true,
  }
);

courseSchema.index({ instructor: 1, createdAt: -1 });
courseSchema.index({ published: 1, createdAt: -1 });

courseSchema.methods.toSafeJSON = function toSafeJSON() {
  const isPopulatedInstructor =
    this.instructor &&
    typeof this.instructor === "object" &&
    "name" in this.instructor;

  return {
    id: String(this._id),
    title: this.title,
    description: this.description,
    instructor: isPopulatedInstructor
      ? {
          id: String(this.instructor._id),
          name: this.instructor.name,
        }
      : String(this.instructor),
    published: this.published,
    createdAt: this.createdAt,
    updatedAt: this.updatedAt,
  };
};

export const Course = mongoose.model("Course", courseSchema);
