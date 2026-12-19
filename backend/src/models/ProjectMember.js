import mongoose from "mongoose";
import toJSONPlugin from "./plugins/toJSON.js";

// One row per (project, team member) assignment = a project's team.
// - A team member can be on many projects, with a different projectRole on
//   each (the member's workspace role in TeamMember is only the default).
// - At most one row per project has isProjectManager: true.
// - owner is the DevTrack user who owns both the project and the member.
// Stage 4 can link tasks to TeamMember ids and check them against this.
const projectMemberSchema = new mongoose.Schema(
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
      immutable: true,
    },

    teamMember: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "TeamMember",
      required: [true, "Team member is required"],
      immutable: true,
    },

    // Role on this project, e.g. "Backend Developer" (free text)
    projectRole: {
      type: String,
      required: [true, "Project role is required"],
      trim: true,
      maxlength: [60, "Project role cannot exceed 60 characters"],
    },

    isProjectManager: {
      type: Boolean,
      default: false,
    },

    assignedAt: {
      type: Date,
      default: Date.now,
      immutable: true,
    },
  },
  { timestamps: true }
);

// A member can be on a project only once
projectMemberSchema.index({ project: 1, teamMember: 1 }, { unique: true });

// Only one project manager per project
projectMemberSchema.index(
  { project: 1 },
  { unique: true, partialFilterExpression: { isProjectManager: true }, name: "one_manager_per_project" }
);

// All assignments of a user (Project Teams overview) / of one member
projectMemberSchema.index({ owner: 1, project: 1 });
projectMemberSchema.index({ owner: 1, teamMember: 1 });

projectMemberSchema.plugin(toJSONPlugin);

const ProjectMember = mongoose.model("ProjectMember", projectMemberSchema);

export default ProjectMember;
