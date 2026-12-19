// Enum values shared by the models. They match the options in the frontend
// exactly, so existing data and dropdowns keep working unchanged.

export const PROJECT_STATUSES = ["In Progress", "Completed"];

export const TASK_PRIORITIES = ["Low", "Medium", "High", "Critical"];
export const TASK_STATUSES = ["Todo", "In Progress", "In Review", "Completed"];

export const DEPLOYMENT_ENVIRONMENTS = ["Development", "Staging", "Production"];
export const DEPLOYMENT_STATUSES = ["Pending", "Successful", "Failed", "Rolled Back"];

export const ACTIVITY_TYPES = ["project", "task", "deployment"];

// Team members: suggested roles for the UI. Custom roles are also allowed,
// so `role` is validated as free text rather than against this list.
export const TEAM_MEMBER_ROLES = [
  "Project Manager",
  "Team Lead",
  "Frontend Developer",
  "Backend Developer",
  "Full Stack Developer",
  "UI/UX Designer",
  "Tester / QA Engineer",
  "DevOps Engineer",
  "Database Administrator",
  "Business Analyst",
  "Other",
];
export const TEAM_MEMBER_STATUSES = ["Active", "Inactive"];
export const MAX_SKILLS = 30;

export const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// Dates are stored as "YYYY-MM-DD" strings, the same format the frontend's
// <input type="date"> produces. This avoids timezone shifts, and the format
// still sorts and range-queries correctly as a string.
export const DATE_ONLY_REGEX = /^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/;
