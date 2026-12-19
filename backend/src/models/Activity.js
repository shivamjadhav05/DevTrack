import mongoose from "mongoose";
import toJSONPlugin from "./plugins/toJSON.js";
import { ACTIVITY_TYPES } from "./constants.js";

// Maps an activity type to the model its entityId points at
const TYPE_TO_MODEL = {
  project: "Project",
  task: "Task",
  deployment: "Deployment",
};

const activitySchema = new mongoose.Schema(
  {
    owner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: [true, "Owner is required"],
      immutable: true,
    },

    type: {
      type: String,
      required: [true, "Activity type is required"],
      enum: {
        values: ACTIVITY_TYPES,
        message: "Type must be one of: " + ACTIVITY_TYPES.join(", "),
      },
    },

    // e.g. "Project Created", "Task Status Updated"
    title: {
      type: String,
      required: [true, "Activity title is required"],
      trim: true,
      maxlength: [100, "Title cannot exceed 100 characters"],
    },

    description: {
      type: String,
      required: [true, "Activity description is required"],
      trim: true,
      maxlength: [500, "Description cannot exceed 500 characters"],
    },

    // Optional link to the record the activity is about. History is kept
    // after that record is deleted, so this may point at nothing.
    entityId: {
      type: mongoose.Schema.Types.ObjectId,
      default: null,
    },
  },
  {
    // The activity time is createdAt. It replaces the frontend's
    // locale-formatted `date` string; the frontend will format it for display.
    timestamps: true,
  }
);

// Virtual so entityId can be populated with the right model when needed
activitySchema.virtual("entity", {
  ref: (doc) => TYPE_TO_MODEL[doc.type],
  localField: "entityId",
  foreignField: "_id",
  justOne: true,
});

// Activity timeline, newest first
activitySchema.index({ owner: 1, createdAt: -1 });

activitySchema.plugin(toJSONPlugin);

const Activity = mongoose.model("Activity", activitySchema);

export default Activity;
