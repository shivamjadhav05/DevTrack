import { TeamMember, ProjectMember, Task } from "../models/index.js";
import findOwned from "../utils/findOwned.js";
import ApiError from "../utils/ApiError.js";
import { queryParam, escapeRegex } from "../validators/schema.js";

// Rejects an email already used by another member of the same workspace.
// (The unique index also catches races that slip past this check.)
const duplicateEmailError = () =>
  new ApiError(409, "A team member with this email already exists in your workspace", {
    email: "This email is already used by another team member",
  });

async function assertEmailAvailable(owner, email, exceptId) {
  if (!email) return;
  const filter = { owner, email };
  if (exceptId) filter._id = { $ne: exceptId };
  if (await TeamMember.exists(filter)) throw duplicateEmailError();
}

// Runs a save and turns a unique-index clash (two requests racing with the
// same email) into the same 409 as the check above.
async function saveMember(save) {
  try {
    return await save();
  } catch (error) {
    if (error.code === 11000) throw duplicateEmailError();
    throw error;
  }
}

// GET /api/team-members?search=&role=&status=&department=
// search matches name, email, role, department, designation or a skill
export async function listTeamMembers(req, res) {
  const filter = { owner: req.user._id };

  const search = queryParam(req, "search");
  if (search) {
    const rx = new RegExp(escapeRegex(search), "i");
    filter.$or = [
      { name: rx },
      { email: rx },
      { role: rx },
      { department: rx },
      { designation: rx },
      { skills: rx },
    ];
  }

  const role = queryParam(req, "role");
  if (role) filter.role = role;

  const status = queryParam(req, "status");
  if (status) filter.status = status;

  const department = queryParam(req, "department");
  if (department) filter.department = department;

  const members = await TeamMember.find(filter).sort({ createdAt: -1 });

  res.json({ success: true, count: members.length, members });
}

// GET /api/team-members/:id
export async function getTeamMember(req, res) {
  const member = await findOwned(TeamMember, req.params.id, req.user._id, "Team member");
  res.json({ success: true, member });
}

// POST /api/team-members
export async function createTeamMember(req, res) {
  const owner = req.user._id;
  await assertEmailAvailable(owner, req.body.email);

  const member = await saveMember(() => TeamMember.create({ ...req.body, owner }));

  res.status(201).json({ success: true, member });
}

// PUT /api/team-members/:id
export async function updateTeamMember(req, res) {
  const owner = req.user._id;
  const member = await findOwned(TeamMember, req.params.id, owner, "Team member");

  await assertEmailAvailable(owner, req.body.email, member._id);

  member.set(req.body);
  await saveMember(() => member.save());

  res.json({ success: true, member });
}

// DELETE /api/team-members/:id
// Also removes the member from every project team.
export async function deleteTeamMember(req, res) {
  const owner = req.user._id;
  const member = await findOwned(TeamMember, req.params.id, owner, "Team member");

  const [assignments, tasks] = await Promise.all([
    ProjectMember.deleteMany({ owner, teamMember: member._id }),
    Task.updateMany({ owner, assignee: member._id }, { $set: { assignee: null, assignedTo: "" } }),
  ]);
  await member.deleteOne();

  res.json({
    success: true,
    message: "Team member deleted",
    deleted: {
      member: member._id,
      projectAssignments: assignments.deletedCount,
      unassignedTasks: tasks.modifiedCount,
    },
  });
}
