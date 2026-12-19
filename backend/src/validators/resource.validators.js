import { buildValidator } from "./schema.js";
import {
  PROJECT_STATUSES,
  TASK_PRIORITIES,
  TASK_STATUSES,
  DEPLOYMENT_ENVIRONMENTS,
  DEPLOYMENT_STATUSES,
  TEAM_MEMBER_STATUSES,
  MAX_SKILLS,
} from "../models/constants.js";

// ---------- Projects ----------
const projectSpec = {
  name: { type: "string", required: true, max: 100, label: "Project name" },
  description: { type: "string", required: true, max: 1000, label: "Description" },
  status: { type: "enum", values: PROJECT_STATUSES, label: "Status" },
};
export const validateProjectCreate = buildValidator(projectSpec, "create");
export const validateProjectUpdate = buildValidator(projectSpec, "update");

// ---------- Tasks ----------
const taskSpec = {
  name: { type: "string", required: true, max: 200, label: "Task name" },
  project: { type: "objectId", required: true, label: "Project" },
  priority: { type: "enum", values: TASK_PRIORITIES, label: "Priority" },
  status: { type: "enum", values: TASK_STATUSES, label: "Status" },
  dueDate: { type: "date", nullable: true, label: "Due date" },
  // A TeamMember id (must be on the project's team) or null to unassign
  assignee: { type: "objectId", nullable: true, label: "Assignee" },
  // Legacy free-text name; replaced by the member's name when assignee is set
  assignedTo: { type: "string", max: 100, label: "Assigned developer" },
};
export const validateTaskCreate = buildValidator(taskSpec, "create");
export const validateTaskUpdate = buildValidator(taskSpec, "update");
export const validateTaskStatus = buildValidator(
  { status: { type: "enum", values: TASK_STATUSES, required: true, label: "Status" } },
  "create"
);

// ---------- Deployments ----------
const deploymentSpec = {
  version: { type: "string", required: true, max: 50, label: "Version" },
  project: { type: "objectId", required: true, label: "Project" },
  environment: { type: "enum", values: DEPLOYMENT_ENVIRONMENTS, label: "Environment" },
  status: { type: "enum", values: DEPLOYMENT_STATUSES, label: "Status" },
  developer: { type: "string", required: true, max: 100, label: "Developer name" },
  date: { type: "date", required: true, label: "Deployment date" },
  notes: { type: "string", max: 2000, label: "Notes" },
};
export const validateDeploymentCreate = buildValidator(deploymentSpec, "create");
export const validateDeploymentUpdate = buildValidator(deploymentSpec, "update");

// ---------- Team members ----------
// role is free text so custom roles work; TEAM_MEMBER_ROLES are suggestions.
const teamMemberSpec = {
  name: { type: "string", required: true, max: 100, label: "Name" },
  email: { type: "email", nullable: true, label: "Email" },
  role: { type: "string", required: true, max: 60, label: "Role" },
  department: { type: "string", nullable: true, max: 100, label: "Department" },
  designation: { type: "string", nullable: true, max: 100, label: "Designation" },
  status: { type: "enum", values: TEAM_MEMBER_STATUSES, label: "Status" },
  skills: { type: "stringArray", maxItems: MAX_SKILLS, maxLength: 40, label: "Skills" },
};
export const validateTeamMemberCreate = buildValidator(teamMemberSpec, "create");
export const validateTeamMemberUpdate = buildValidator(teamMemberSpec, "update");

// ---------- Project teams ----------
// projectRole is optional when adding: it defaults to the member's own role.
export const validateProjectMemberAdd = buildValidator(
  {
    teamMember: { type: "objectId", required: true, label: "Team member" },
    projectRole: { type: "string", max: 60, label: "Project role" },
  },
  "create"
);
export const validateProjectMemberRole = buildValidator(
  { projectRole: { type: "string", required: true, max: 60, label: "Project role" } },
  "create"
);
export const validateProjectManager = buildValidator(
  { teamMember: { type: "objectId", required: true, label: "Team member" } },
  "create"
);
