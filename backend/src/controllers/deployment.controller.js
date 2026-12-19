import mongoose from "mongoose";
import { Deployment, Project } from "../models/index.js";
import findOwned from "../utils/findOwned.js";
import logActivity from "../utils/logActivity.js";
import ApiError from "../utils/ApiError.js";
import { queryParam, escapeRegex } from "../validators/schema.js";

// GET /api/deployments?search=&environment=&status=&project=
// search matches version, developer or project name (as in the frontend)
export async function listDeployments(req, res) {
  const owner = req.user._id;
  const filter = { owner };

  const search = queryParam(req, "search");
  if (search) {
    const rx = new RegExp(escapeRegex(search), "i");
    const matchingProjects = await Project.find({ owner, name: rx }).distinct("_id");
    filter.$or = [
      { version: rx },
      { developer: rx },
      { project: { $in: matchingProjects } },
    ];
  }

  const environment = queryParam(req, "environment");
  if (environment) filter.environment = environment;

  const status = queryParam(req, "status");
  if (status) filter.status = status;

  const project = queryParam(req, "project");
  if (project) {
    if (!mongoose.isObjectIdOrHexString(project)) {
      throw new ApiError(400, "project filter is not a valid id");
    }
    filter.project = project;
  }

  const deployments = await Deployment.find(filter).sort({ date: -1, createdAt: -1 });

  res.json({ success: true, count: deployments.length, deployments });
}

// GET /api/deployments/:id
export async function getDeployment(req, res) {
  const deployment = await findOwned(Deployment, req.params.id, req.user._id, "Deployment");
  res.json({ success: true, deployment });
}

// POST /api/deployments
// The model's ownership check rejects a project that is not the user's.
export async function createDeployment(req, res) {
  const deployment = await Deployment.create({ ...req.body, owner: req.user._id });

  await logActivity(
    req.user._id,
    "deployment",
    "Deployment Created",
    `Version ${deployment.version} was deployed to ${deployment.environment} with status ${deployment.status}.`,
    deployment._id
  );

  res.status(201).json({ success: true, deployment });
}

// PUT /api/deployments/:id
export async function updateDeployment(req, res) {
  const deployment = await findOwned(Deployment, req.params.id, req.user._id, "Deployment");

  deployment.set(req.body);
  await deployment.save(); // save() re-runs the project ownership check

  await logActivity(
    req.user._id,
    "deployment",
    "Deployment Updated",
    `Version ${deployment.version} was updated successfully.`,
    deployment._id
  );

  res.json({ success: true, deployment });
}

// DELETE /api/deployments/:id
export async function deleteDeployment(req, res) {
  const deployment = await findOwned(Deployment, req.params.id, req.user._id, "Deployment");

  await deployment.deleteOne();

  await logActivity(
    req.user._id,
    "deployment",
    "Deployment Deleted",
    `Deployment ${deployment.version} was deleted successfully.`,
    deployment._id
  );

  res.json({ success: true, message: "Deployment deleted", id: deployment._id });
}
