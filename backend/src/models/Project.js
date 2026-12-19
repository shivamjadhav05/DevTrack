import mongoose from "mongoose";
import toJSONPlugin from "./plugins/toJSON.js";
import { PROJECT_STATUSES } from "./constants.js";

const projectSchema = new mongoose.Schema(
  {
    owner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: [true, "Owner is required"],
      immutable: true,
    },

    name: {
      type: String,
      required: [true, "Project name is required"],
      trim: true,
      maxlength: [100, "Project name cannot exceed 100 characters"],
    },

    description: {
      type: String,
      required: [true, "Project description is required"],
      trim: true,
      maxlength: [1000, "Description cannot exceed 1000 characters"],
    },

    status: {
      type: String,
      enum: {
        values: PROJECT_STATUSES,
        message: "Status must be one of: " + PROJECT_STATUSES.join(", "),
      },
      default: "In Progress",
    },

    // Note: progress is not stored. The frontend calculates it from the
    // project's task statuses, and B5 will do the same on the server.
  },
  { timestamps: true }
);

// List a user's projects, newest first
projectSchema.index({ owner: 1, createdAt: -1 });
// Filter a user's projects by status
projectSchema.index({ owner: 1, status: 1 });

projectSchema.plugin(toJSONPlugin);

const Project = mongoose.model("Project", projectSchema);

export default Project;
