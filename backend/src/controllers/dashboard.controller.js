import { Project, Task, Deployment } from "../models/index.js";
import ApiError from "../utils/ApiError.js";
import { queryParam } from "../validators/schema.js";
import { DATE_ONLY_REGEX } from "../models/constants.js";

// Same weights the frontend uses for automatic project progress
const STATUS_PROGRESS = { Todo: 0, "In Progress": 50, "In Review": 75, Completed: 100 };

// Server's local date as "YYYY-MM-DD"
function localToday() {
  const d = new Date();
  return [
    d.getFullYear(),
    String(d.getMonth() + 1).padStart(2, "0"),
    String(d.getDate()).padStart(2, "0"),
  ].join("-");
}

// Counts per value of `field`, e.g. { "In Progress": 2, Completed: 1 }
async function countBy(Model, owner, field) {
  const rows = await Model.aggregate([
    { $match: { owner } },
    { $group: { _id: `$${field}`, count: { $sum: 1 } } },
  ]);
  return Object.fromEntries(rows.map((r) => [r._id, r.count]));
}

// GET /api/dashboard/stats?today=YYYY-MM-DD
// `today` is optional: the frontend sends the browser's date so "overdue"
// matches the user's timezone. Without it, the server's date is used.
export async function getDashboardStats(req, res) {
  const owner = req.user._id;

  const today = queryParam(req, "today") ?? localToday();
  if (!DATE_ONLY_REGEX.test(today)) {
    throw new ApiError(400, "today must be a date in YYYY-MM-DD format");
  }

  const [projectStatus, taskStatus, deploymentStatus, overdueTasks, progressRows, assignedTasks] =
    await Promise.all([
      countBy(Project, owner, "status"),
      countBy(Task, owner, "status"),
      countBy(Deployment, owner, "status"),

      // Not completed and due before today (dates are "YYYY-MM-DD" strings)
      Task.countDocuments({
        owner,
        status: { $ne: "Completed" },
        dueDate: { $ne: null, $lt: today },
      }),

      // Average status weight of each project's tasks
      Task.aggregate([
        { $match: { owner } },
        {
          $group: {
            _id: "$project",
            taskCount: { $sum: 1 },
            avg: {
              $avg: {
                $switch: {
                  branches: Object.entries(STATUS_PROGRESS).map(([status, value]) => ({
                    case: { $eq: ["$status", status] },
                    then: value,
                  })),
                  default: 0,
                },
              },
            },
          },
        },
      ]),

      // Linked to a team member (old typed names are not counted)
      Task.countDocuments({ owner, assignee: { $ne: null } }),
    ]);

  const sum = (counts) => Object.values(counts).reduce((a, b) => a + b, 0);

  // Every project gets an entry; projects without tasks are at 0%
  const progressByProject = new Map(progressRows.map((r) => [String(r._id), r]));
  const projects = await Project.find({ owner }).select("_id").lean();
  const projectProgress = projects.map((p) => {
    const row = progressByProject.get(String(p._id));
    return {
      project: String(p._id),
      taskCount: row?.taskCount ?? 0,
      progress: row ? Math.round(row.avg) : 0,
    };
  });

  res.json({
    success: true,
    today,
    stats: {
      projects: {
        total: sum(projectStatus),
        inProgress: projectStatus["In Progress"] ?? 0,
        completed: projectStatus.Completed ?? 0,
      },
      tasks: {
        total: sum(taskStatus),
        // "Active" = In Progress + In Review, as on the current dashboard
        active: (taskStatus["In Progress"] ?? 0) + (taskStatus["In Review"] ?? 0),
        completed: taskStatus.Completed ?? 0,
        pending: taskStatus.Todo ?? 0,
        overdue: overdueTasks,
        assigned: assignedTasks,
        unassigned: sum(taskStatus) - assignedTasks,
      },
      deployments: {
        total: sum(deploymentStatus),
        successful: deploymentStatus.Successful ?? 0,
        failed: deploymentStatus.Failed ?? 0,
        pending: deploymentStatus.Pending ?? 0,
        rolledBack: deploymentStatus["Rolled Back"] ?? 0,
      },
      projectProgress,
    },
  });
}
