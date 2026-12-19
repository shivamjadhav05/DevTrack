import { Project, Task, Deployment, ProjectMember } from "../models/index.js";
import findOwned from "../utils/findOwned.js";
import logActivity from "../utils/logActivity.js";
import { queryParam, escapeRegex } from "../validators/schema.js";

// GET /api/projects?search=&status=
export async function listProjects(req, res) {
  const filter = { owner: req.user._id };

  const search = queryParam(req, "search");
  if (search) {
    const rx = new RegExp(escapeRegex(search), "i");
    filter.$or = [{ name: rx }, { description: rx }];
  }

  const status = queryParam(req, "status");
  if (status) filter.status = status;

  const projects = await Project.find(filter).sort({ createdAt: -1 });

  res.json({ success: true, count: projects.length, projects });
}

// GET /api/projects/:id
export async function getProject(req, res) {
  const project = await findOwned(Project, req.params.id, req.user._id, "Project");
  res.json({ success: true, project });
}

// POST /api/projects
export async function createProject(req, res) {
  const project = await Project.create({ ...req.body, owner: req.user._id });

  await logActivity(
    req.user._id,
    "project",
    "Project Created",
    `New project "${project.name}" was created successfully.`,
    project._id
  );

  res.status(201).json({ success: true, project });
}

// PUT /api/projects/:id
export async function updateProject(req, res) {
  const project = await findOwned(Project, req.params.id, req.user._id, "Project");

  project.set(req.body);
  await project.save();

  await logActivity(
    req.user._id,
    "project",
    "Project Updated",
    `Project "${project.name}" was updated successfully.`,
    project._id
  );

  res.json({ success: true, project });
}

// DELETE /api/projects/:id
// Also deletes the project's tasks, deployments and team assignments, so no
// orphaned records ("Deleted Project") are left behind. Team members
// themselves stay in the workspace.
export async function deleteProject(req, res) {
  const owner = req.user._id;
  const project = await findOwned(Project, req.params.id, owner, "Project");

  const [tasks, deployments, team] = await Promise.all([
    Task.deleteMany({ owner, project: project._id }),
    Deployment.deleteMany({ owner, project: project._id }),
    ProjectMember.deleteMany({ owner, project: project._id }),
  ]);
  await project.deleteOne();

  await logActivity(
    owner,
    "project",
    "Project Deleted",
    `Project "${project.name}" was deleted.`,
    project._id
  );

  res.json({
    success: true,
    message: "Project deleted",
    deleted: {
      project: project._id,
      tasks: tasks.deletedCount,
      deployments: deployments.deletedCount,
      teamAssignments: team.deletedCount,
    },
  });
}
