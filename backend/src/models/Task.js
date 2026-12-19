import mongoose from "mongoose";
import toJSONPlugin from "./plugins/toJSON.js";
import projectOwnershipPlugin from "./plugins/projectOwnership.js";
import { TASK_PRIORITIES, TASK_STATUSES, DATE_ONLY_REGEX } from "./constants.js";

const taskSchema = new mongoose.Schema(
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

    name: {
      type: String,
      required: [true, "Task name is required"],
      trim: true,
      maxlength: [200, "Task name cannot exceed 200 characters"],
    },

    priority: {
      type: String,
      enum: {
        values: TASK_PRIORITIES,
        message: "Priority must be one of: " + TASK_PRIORITIES.join(", "),
      },
      default: "Medium",
    },

    status: {
      type: String,
      enum: {
        values: TASK_STATUSES,
        message: "Status must be one of: " + TASK_STATUSES.join(", "),
      },
      default: "Todo",
    },

    // "YYYY-MM-DD", or null when no due date is set
    dueDate: {
      type: String,
      default: null,
      match: [DATE_ONLY_REGEX, "Due date must be in YYYY-MM-DD format"],
    },

    // The TeamMember this task is assigned to (must be on the project's
    // team), or null when unassigned.
    assignee: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "TeamMember",
      default: null,
    },

    // Assignee's display name. With an assignee it is a copy of the
    // member's name (kept for older clients); tasks created before team
    // assignment may hold a plain typed name here with no assignee.
    assignedTo: {
      type: String,
      trim: true,
      maxlength: [100, "Assignee name cannot exceed 100 characters"],
      default: "",
    },
  },
  { timestamps: true }
);

// Before saving: an assignee must be one of the owner's team members AND be
// on this task's project team. Re-checked when the project changes. Also
// keeps assignedTo in step with the assignee.
taskSchema.pre("validate", async function () {
  const assigneeChanged = this.isModified("assignee");
  if (!assigneeChanged && !this.isModified("project") && !this.isModified("assignedTo")) return;

  if (!this.assignee) {
    if (assigneeChanged && !this.isNew) this.assignedTo = ""; // unassigned
    return;
  }
  if (!this.project || !this.owner) return; // "required" validators report these

  const [member, onTeam] = await Promise.all([
    mongoose.model("TeamMember").findOne({ _id: this.assignee, owner: this.owner }).select("name"),
    mongoose.model("ProjectMember").exists({ owner: this.owner, project: this.project, teamMember: this.assignee }),
  ]);

  if (!member) {
    this.invalidate("assignee", "Team member not found", this.assignee);
  } else if (!onTeam) {
    this.invalidate("assignee", "The assigned member is not on this project's team", this.assignee);
  } else {
    this.assignedTo = member.name;
  }
});

// A user's tasks for one project (project page, progress, cascade delete)
taskSchema.index({ owner: 1, project: 1 });
// Filter a user's tasks by status (dashboard counts, status filter)
taskSchema.index({ owner: 1, status: 1 });
// Overdue / upcoming lookups
taskSchema.index({ owner: 1, dueDate: 1 });
// Tasks per assignee (My Tasks member filter, team workload)
taskSchema.index({ owner: 1, assignee: 1 });

taskSchema.plugin(toJSONPlugin);
taskSchema.plugin(projectOwnershipPlugin);

const Task = mongoose.model("Task", taskSchema);

export default Task;
