import mongoose from "mongoose";
import { Task, ProjectMember } from "../models/index.js";
import findOwned from "../utils/findOwned.js";
import logActivity from "../utils/logActivity.js";
import ApiError from "../utils/ApiError.js";
import { queryParam, escapeRegex } from "../validators/schema.js";

// Task JSON with the assignee expanded to
// { id, name, role, status, projectRole } (projectRole = role on this
// task's project team). Tasks without an assignee keep assignee: null.
async function withAssignees(owner, tasks) {
  const list = Array.isArray(tasks) ? tasks : [tasks];
  await Task.populate(list, { path: "assignee", select: "name role status" });

  const memberIds = [...new Set(list.filter((t) => t.assignee).map((t) => String(t.assignee._id)))];
  const rows = memberIds.length
    ? await ProjectMember.find({ owner, teamMember: { $in: memberIds } })
        .select("project teamMember projectRole")
        .lean()
    : [];
  const roles = new Map(rows.map((r) => [`${r.project}:${r.teamMember}`, r.projectRole]));

  const json = list.map((task) => {
    const out = task.toJSON();
    if (out.assignee) {
      out.assignee.projectRole = roles.get(`${task.project}:${task.assignee._id}`) ?? null;
    }
    return out;
  });
  return Array.isArray(tasks) ? json : json[0];
}

// GET /api/tasks?search=&status=&priority=&assignee=&project=
// assignee: a team member id, "unassigned", or an old free-text name
export async function listTasks(req, res) {
  const owner = req.user._id;
  const filter = { owner };

  const search = queryParam(req, "search");
  if (search) filter.name = new RegExp(escapeRegex(search), "i");

  const status = queryParam(req, "status");
  if (status) filter.status = status;

  const priority = queryParam(req, "priority");
  if (priority) filter.priority = priority;

  const assignee = queryParam(req, "assignee");
  if (assignee === "unassigned") {
    filter.assignee = null;
    filter.assignedTo = { $in: ["", null] };
  } else if (assignee && mongoose.isObjectIdOrHexString(assignee)) {
    filter.assignee = assignee;
  } else if (assignee) {
    filter.assignee = null; // legacy typed names
    filter.assignedTo = assignee;
  }

  const project = queryParam(req, "project");
  if (project) {
    if (!mongoose.isObjectIdOrHexString(project)) {
      throw new ApiError(400, "project filter is not a valid id");
    }
    filter.project = project;
  }

  const tasks = await Task.find(filter).sort({ createdAt: -1 });

  res.json({ success: true, count: tasks.length, tasks: await withAssignees(owner, tasks) });
}

// GET /api/tasks/:id
export async function getTask(req, res) {
  const task = await findOwned(Task, req.params.id, req.user._id, "Task");
  res.json({ success: true, task: await withAssignees(req.user._id, task) });
}

// POST /api/tasks
// The model checks that the project is the user's and that the assignee
// (if any) is on that project's team.
export async function createTask(req, res) {
  const owner = req.user._id;
  const task = await Task.create({ ...req.body, owner });

  const assigned = task.assignee ? ` and assigned to ${task.assignedTo}` : "";
  await logActivity(
    owner,
    "task",
    "Task Created",
    `New task "${task.name}" was created${assigned}.`,
    task._id
  );

  res.status(201).json({ success: true, task: await withAssignees(owner, task) });
}

// PUT /api/tasks/:id
export async function updateTask(req, res) {
  const owner = req.user._id;
  const task = await findOwned(Task, req.params.id, owner, "Task");

  const before = { id: task.assignee ? String(task.assignee) : null, name: task.assignedTo };

  task.set(req.body);
  await task.save(); // re-runs the project ownership and team membership checks

  await logActivity(owner, "task", "Task Updated", `Task "${task.name}" was updated successfully.`, task._id);

  const afterId = task.assignee ? String(task.assignee) : null;
  if (afterId !== before.id) {
    let title;
    let text;
    if (!afterId) {
      title = "Task Unassigned";
      text = `Task "${task.name}" is no longer assigned to ${before.name || "anyone"}.`;
    } else if (!before.id) {
      title = "Task Assigned";
      text = `Task "${task.name}" was assigned to ${task.assignedTo}.`;
    } else {
      title = "Task Reassigned";
      text = `Task "${task.name}" was reassigned from ${before.name} to ${task.assignedTo}.`;
    }
    await logActivity(owner, "task", title, text, task._id);
  }

  res.json({ success: true, task: await withAssignees(owner, task) });
}

// PATCH /api/tasks/:id/status
export async function updateTaskStatus(req, res) {
  const owner = req.user._id;
  const task = await findOwned(Task, req.params.id, owner, "Task");

  task.status = req.body.status;
  await task.save();

  await logActivity(
    owner,
    "task",
    "Task Status Updated",
    `Task "${task.name}" status changed to ${task.status}.`,
    task._id
  );

  res.json({ success: true, task: await withAssignees(owner, task) });
}

// DELETE /api/tasks/:id
export async function deleteTask(req, res) {
  const task = await findOwned(Task, req.params.id, req.user._id, "Task");

  await task.deleteOne();

  await logActivity(
    req.user._id,
    "task",
    "Task Deleted",
    `Task "${task.name}" was deleted.`,
    task._id
  );

  res.json({ success: true, message: "Task deleted", id: task._id });
}
