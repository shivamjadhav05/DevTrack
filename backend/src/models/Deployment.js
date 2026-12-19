import mongoose from "mongoose";
import toJSONPlugin from "./plugins/toJSON.js";
import projectOwnershipPlugin from "./plugins/projectOwnership.js";
import {
  DEPLOYMENT_ENVIRONMENTS,
  DEPLOYMENT_STATUSES,
  DATE_ONLY_REGEX,
} from "./constants.js";

const deploymentSchema = new mongoose.Schema(
  {
    owner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: [true, "Owner is required"],
      immutable: true,
    },

    project: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Project",
      required: [true, "Project is required"],
    },

    version: {
      type: String,
      required: [true, "Version is required"],
      trim: true,
      maxlength: [50, "Version cannot exceed 50 characters"],
    },

    environment: {
      type: String,
      enum: {
        values: DEPLOYMENT_ENVIRONMENTS,
        message: "Environment must be one of: " + DEPLOYMENT_ENVIRONMENTS.join(", "),
      },
      default: "Development",
    },

    status: {
      type: String,
      enum: {
        values: DEPLOYMENT_STATUSES,
        message: "Status must be one of: " + DEPLOYMENT_STATUSES.join(", "),
      },
      default: "Pending",
    },

    // Plain text developer name (not linked to a User account)
    developer: {
      type: String,
      required: [true, "Developer name is required"],
      trim: true,
      maxlength: [100, "Developer name cannot exceed 100 characters"],
    },

    // Deployment date, "YYYY-MM-DD"
    date: {
      type: String,
      required: [true, "Deployment date is required"],
      match: [DATE_ONLY_REGEX, "Deployment date must be in YYYY-MM-DD format"],
    },

    notes: {
      type: String,
      trim: true,
      maxlength: [2000, "Notes cannot exceed 2000 characters"],
      default: "",
    },
  },
  { timestamps: true }
);

// Deployment history, newest first
deploymentSchema.index({ owner: 1, date: -1 });
// A user's deployments for one project (cascade delete, project view)
deploymentSchema.index({ owner: 1, project: 1 });
// Environment + status filters and dashboard counts
deploymentSchema.index({ owner: 1, environment: 1, status: 1 });

deploymentSchema.plugin(toJSONPlugin);
deploymentSchema.plugin(projectOwnershipPlugin);

const Deployment = mongoose.model("Deployment", deploymentSchema);

export default Deployment;
