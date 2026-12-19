import mongoose from "mongoose";
import { Project, TeamMember, ProjectMember, Task } from "../models/index.js";
import findOwned from "../utils/findOwned.js";
import ApiError from "../utils/ApiError.js";
import logActivity from "../utils/logActivity.js";

// Team member fields returned with each assignment (never anything else)
const MEMBER_FIELDS = "name email role department designation status skills";

const byManagerThenDate = (a, b) =>
  Number(b.isProjectManager) - Number(a.isProjectManager) || a.assignedAt - b.assignedAt;

// The project's assignments with member details, manager first.
// Rows whose member no longer exists are skipped.
async function loadTeam(owner, projectId) {
  const rows = await ProjectMember.find({ owner, project: projectId }).populate("teamMember", MEMBER_FIELDS);
  return rows.filter((row) => row.teamMember).sort(byManagerThenDate);
}

// Finds a member's assignment on a project, or 404s
async function findAssignment(owner, projectId, memberId) {
  const row = mongoose.isObjectIdOrHexString(memberId)
    ? await ProjectMember.findOne({ owner, project: projectId, teamMember: memberId })
    : null;
  if (!row) throw new ApiError(404, "This team member is not on the project");
  return row;
}

// Unique-index clashes from two requests racing each other
async function saveAssignment(save) {
  try {
    return await save();
  } catch (error) {
    if (error.code !== 11000) throw error;
    if (error.keyPattern?.teamMember) {
      throw new ApiError(409, "This team member is already on the project", {
        teamMember: "Already assigned to this project",
      });
    }
    throw new ApiError(409, "This project already has a project manager. Please try again.");
  }
}

// GET /api/project-teams
// Every assignment in the user's workspace (for the Project Teams overview)
export async function listProjectTeams(req, res) {
  const rows = await ProjectMember.find({ owner: req.user._id })
    .populate("teamMember", MEMBER_FIELDS)
    .sort({ assignedAt: 1 });
  const assignments = rows.filter((row) => row.teamMember);

  res.json({ success: true, count: assignments.length, assignments });
}

// GET /api/project-teams/workload
// Task counts per (project, assigned member), counted from the Task
// collection: total, todo, inProgress (In Progress + In Review), completed.
export async function getTeamWorkload(req, res) {
  const rows = await Task.aggregate([
    { $match: { owner: req.user._id, assignee: { $ne: null } } },
    {
      $group: {
        _id: { project: "$project", teamMember: "$assignee", status: "$status" },
        count: { $sum: 1 },
      },
    },
  ]);

  const byKey = new Map();
  for (const { _id, count } of rows) {
    const key = `${_id.project}:${_id.teamMember}`;
    if (!byKey.has(key)) {
      byKey.set(key, {
        project: String(_id.project),
        teamMember: String(_id.teamMember),
        total: 0,
        todo: 0,
        inProgress: 0,
        completed: 0,
      });
    }
    const entry = byKey.get(key);
    entry.total += count;
    if (_id.status === "Todo") entry.todo += count;
    else if (_id.status === "Completed") entry.completed += count;
    else entry.inProgress += count; // In Progress, In Review
  }

  const workload = [...byKey.values()];
  res.json({ success: true, count: workload.length, workload });
}

// GET /api/project-teams/:projectId
export async function getProjectTeam(req, res) {
  const owner = req.user._id;
  const project = await findOwned(Project, req.params.projectId, owner, "Project");
  const team = await loadTeam(owner, project._id);

  res.json({ success: true, project, count: team.length, team });
}

// POST /api/project-teams/:projectId/members   { teamMember, projectRole? }
export async function addProjectMember(req, res) {
  const owner = req.user._id;
  const project = await findOwned(Project, req.params.projectId, owner, "Project");
  const member = await findOwned(TeamMember, req.body.teamMember, owner, "Team member");

  if (await ProjectMember.exists({ project: project._id, teamMember: member._id })) {
    throw new ApiError(409, `${member.name} is already on this project`, {
      teamMember: "Already assigned to this project",
    });
  }

  const assignment = await saveAssignment(() =>
    ProjectMember.create({
      owner,
      project: project._id,
      teamMember: member._id,
      projectRole: req.body.projectRole || member.role,
    })
  );
  await assignment.populate("teamMember", MEMBER_FIELDS);

  await logActivity(
    owner,
    "project",
    "Team Member Added",
    `${member.name} joined "${project.name}" as ${assignment.projectRole}.`,
    project._id
  );

  res.status(201).json({ success: true, assignment });
}

// PATCH /api/project-teams/:projectId/members/:memberId   { projectRole }
export async function updateProjectMemberRole(req, res) {
  const owner = req.user._id;
  const project = await findOwned(Project, req.params.projectId, owner, "Project");
  const assignment = await findAssignment(owner, project._id, req.params.memberId);

  assignment.projectRole = req.body.projectRole;
  await assignment.save();
  await assignment.populate("teamMember", MEMBER_FIELDS);

  await logActivity(
    owner,
    "project",
    "Project Role Changed",
    `${assignment.teamMember.name} is now ${assignment.projectRole} on "${project.name}".`,
    project._id
  );

  res.json({ success: true, assignment });
}

// DELETE /api/project-teams/:projectId/members/:memberId
// (removes the person from this project only; the team member stays)
export async function removeProjectMember(req, res) {
  const owner = req.user._id;
  const project = await findOwned(Project, req.params.projectId, owner, "Project");
  const assignment = await findAssignment(owner, project._id, req.params.memberId);
  await assignment.populate("teamMember", "name");

  await assignment.deleteOne();

  // Their tasks on this project become unassigned (they left the team)
  const unassigned = await Task.updateMany(
    { owner, project: project._id, assignee: assignment.teamMember?._id ?? req.params.memberId },
    { $set: { assignee: null, assignedTo: "" } }
  );

  await logActivity(
    owner,
    "project",
    "Team Member Removed",
    `${assignment.teamMember?.name ?? "A team member"} was removed from "${project.name}".` +
      (unassigned.modifiedCount
        ? ` ${unassigned.modifiedCount} task${unassigned.modifiedCount === 1 ? " was" : "s were"} unassigned.`
        : ""),
    project._id
  );

  res.json({
    success: true,
    message: "Removed from project",
    removed: {
      teamMember: assignment.teamMember?._id ?? null,
      wasProjectManager: assignment.isProjectManager,
      unassignedTasks: unassigned.modifiedCount,
    },
  });
}

// PUT /api/project-teams/:projectId/manager   { teamMember }
// Makes the member the project manager, replacing the current one. A member
// who is not on the team yet is added with the role "Project Manager".
export async function setProjectManager(req, res) {
  const owner = req.user._id;
  const project = await findOwned(Project, req.params.projectId, owner, "Project");
  const member = await findOwned(TeamMember, req.body.teamMember, owner, "Team member");

  const current = await ProjectMember.findOne({ owner, project: project._id, isProjectManager: true });

  if (!current || !current.teamMember.equals(member._id)) {
    if (current) {
      current.isProjectManager = false;
      await current.save();
    }

    const assignment = await ProjectMember.findOne({ owner, project: project._id, teamMember: member._id });
    if (assignment) {
      assignment.isProjectManager = true;
      await saveAssignment(() => assignment.save());
    } else {
      await saveAssignment(() =>
        ProjectMember.create({
          owner,
          project: project._id,
          teamMember: member._id,
          projectRole: "Project Manager",
          isProjectManager: true,
        })
      );
    }

    await logActivity(
      owner,
      "project",
      "Project Manager Assigned",
      `${member.name} is now the project manager of "${project.name}".`,
      project._id
    );
  }

  const team = await loadTeam(owner, project._id);
  res.json({ success: true, project, count: team.length, team });
}

// DELETE /api/project-teams/:projectId/manager
// Clears the manager flag; the person stays on the team.
export async function clearProjectManager(req, res) {
  const owner = req.user._id;
  const project = await findOwned(Project, req.params.projectId, owner, "Project");

  const current = await ProjectMember.findOne({ owner, project: project._id, isProjectManager: true });
  if (!current) throw new ApiError(404, "This project has no project manager");

  current.isProjectManager = false;
  await current.save();

  const team = await loadTeam(owner, project._id);
  res.json({ success: true, project, count: team.length, team });
}
