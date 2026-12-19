// Loads sample data for a demo account.
//
//   npm run seed
//
// Settings (backend/.env):
//   SEED_DEMO_EMAIL     demo account email (default: demo@devtrack.local)
//   SEED_DEMO_NAME      display name       (default: Demo User)
//   SEED_DEMO_PASSWORD  password, at least 8 characters. Only needed the
//                       first time, when the account is created.
//
// Safe to run repeatedly: it only touches the demo account. Each run
// replaces that account's projects, tasks, deployments and activity with
// a fresh copy of the sample data. No other user's data is read or changed.
// Due dates and deployment dates are relative to today, so the dashboard
// always shows a mix of overdue, due-today and upcoming work.

import env from "../config/env.js";
import { connectDB, disconnectDB } from "../config/db.js";
import { User, Project, Task, Deployment, Activity } from "../models/index.js";
import { PASSWORD_MIN_LENGTH } from "../validators/auth.validators.js";

const DEMO_EMAIL = (process.env.SEED_DEMO_EMAIL || "demo@devtrack.local").trim().toLowerCase();
const DEMO_NAME = process.env.SEED_DEMO_NAME || "Demo User";
const DEMO_PASSWORD = process.env.SEED_DEMO_PASSWORD;

// "YYYY-MM-DD" for today plus `days` (negative = in the past)
function day(days) {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return [
    d.getFullYear(),
    String(d.getMonth() + 1).padStart(2, "0"),
    String(d.getDate()).padStart(2, "0"),
  ].join("-");
}

const PROJECTS = [
  { key: "web", name: "Website Redesign", description: "Redesigning the company website.", status: "In Progress" },
  { key: "mobile", name: "Mobile Application", description: "Building a task management app.", status: "In Progress" },
  { key: "analytics", name: "Analytics Dashboard", description: "Project analytics and reporting.", status: "Completed" },
  { key: "payments", name: "Payment Gateway Integration", description: "Integrating online payments and refunds.", status: "In Progress" },
];

// Developer names match the frontend's developer list
const TASKS = [
  { project: "web", name: "Design homepage", priority: "High", status: "In Progress", dueDate: day(2), assignedTo: "Shivam Jadhav" },
  { project: "web", name: "Build responsive navbar", priority: "Medium", status: "Completed", dueDate: day(-5), assignedTo: "Vaishnavi Darekar" },
  { project: "web", name: "SEO audit", priority: "Low", status: "Todo", dueDate: day(10), assignedTo: "Emily Johnson" },
  { project: "mobile", name: "Fix login issue", priority: "Critical", status: "In Review", dueDate: day(-2), assignedTo: "Kapil Jadhav" },
  { project: "mobile", name: "Add push notifications", priority: "High", status: "Todo", dueDate: day(0), assignedTo: "Alex Morgan" },
  { project: "mobile", name: "Offline mode", priority: "Medium", status: "In Progress", dueDate: day(-1), assignedTo: "David Chen" },
  { project: "analytics", name: "Create reports", priority: "Low", status: "Completed", dueDate: day(-10), assignedTo: "Vaishnavi Darekar" },
  { project: "analytics", name: "Export to CSV", priority: "Medium", status: "Completed", dueDate: day(-7), assignedTo: "Sarah Wilson" },
  { project: "payments", name: "Integrate payment API", priority: "Critical", status: "In Progress", dueDate: day(5), assignedTo: "Kapil Jadhav" },
  { project: "payments", name: "Write payment tests", priority: "High", status: "Todo", dueDate: day(7), assignedTo: "Sarah Wilson" },
  { project: "payments", name: "Refund workflow", priority: "Medium", status: "Todo", dueDate: null, assignedTo: "" },
];

const DEPLOYMENTS = [
  { project: "web", version: "v1.0.0", environment: "Production", status: "Successful", developer: "Shivam Jadhav", date: day(-10), notes: "Initial production release" },
  { project: "web", version: "v1.1.0", environment: "Staging", status: "Pending", developer: "Vaishnavi Darekar", date: day(-1), notes: "Homepage redesign preview" },
  { project: "mobile", version: "v1.0.1", environment: "Staging", status: "Failed", developer: "Kapil Jadhav", date: day(-3), notes: "API connection issue" },
  { project: "mobile", version: "v1.0.2", environment: "Staging", status: "Successful", developer: "Kapil Jadhav", date: day(-2), notes: "Fixed API connection timeout" },
  { project: "analytics", version: "v2.0.0", environment: "Production", status: "Successful", developer: "David Chen", date: day(-6), notes: "Analytics dashboard launch" },
  { project: "analytics", version: "v2.0.1", environment: "Production", status: "Rolled Back", developer: "David Chen", date: day(-4), notes: "Chart rendering regression" },
  { project: "payments", version: "v0.1.0", environment: "Development", status: "Pending", developer: "Alex Morgan", date: day(0), notes: "Payment sandbox integration" },
];

async function getDemoUser() {
  const existing = await User.findOne({ email: DEMO_EMAIL });
  if (existing) {
    console.log(`Using existing demo account: ${DEMO_EMAIL}`);
    return existing;
  }

  if (!DEMO_PASSWORD || DEMO_PASSWORD.length < PASSWORD_MIN_LENGTH) {
    throw new Error(
      `Demo account ${DEMO_EMAIL} does not exist yet. Set SEED_DEMO_PASSWORD ` +
        `(at least ${PASSWORD_MIN_LENGTH} characters) in backend/.env to create it.`
    );
  }

  const user = await User.create({ name: DEMO_NAME, email: DEMO_EMAIL, password: DEMO_PASSWORD });
  console.log(`Created demo account: ${DEMO_EMAIL}`);
  return user;
}

async function seed() {
  const user = await getDemoUser();
  const owner = user._id;

  // Clear only the demo account's data
  await Promise.all([
    Task.deleteMany({ owner }),
    Deployment.deleteMany({ owner }),
    Activity.deleteMany({ owner }),
    Project.deleteMany({ owner }),
  ]);

  const activities = [];

  const projectIds = {};
  for (const { key, ...data } of PROJECTS) {
    const project = await Project.create({ ...data, owner });
    projectIds[key] = project._id;
    activities.push({ owner, type: "project", entityId: project._id, title: "Project Created", description: `New project "${project.name}" was created successfully.` });
  }

  const tasks = await Task.create(
    TASKS.map((t) => ({ ...t, project: projectIds[t.project], owner }))
  );
  for (const task of tasks) {
    activities.push({ owner, type: "task", entityId: task._id, title: "Task Created", description: `New task "${task.name}" was created successfully.` });
  }

  const deployments = await Deployment.create(
    DEPLOYMENTS.map((d) => ({ ...d, project: projectIds[d.project], owner }))
  );
  for (const dep of deployments) {
    activities.push({ owner, type: "deployment", entityId: dep._id, title: "Deployment Created", description: `Version ${dep.version} was deployed to ${dep.environment} with status ${dep.status}.` });
  }

  // Created one at a time so they keep this order in the timeline
  for (const activity of activities) {
    await Activity.create(activity);
  }

  console.log(
    `Seeded ${PROJECTS.length} projects, ${tasks.length} tasks, ` +
      `${deployments.length} deployments, ${activities.length} activities.`
  );
}

try {
  await connectDB();
  await seed();
  console.log(`Done. Log in as ${DEMO_EMAIL} (${env.nodeEnv}).`);
  await disconnectDB();
} catch (error) {
  console.error(`Seed failed: ${error.message}`);
  await disconnectDB().catch(() => {});
  process.exit(1);
}
