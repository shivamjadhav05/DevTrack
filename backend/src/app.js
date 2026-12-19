import express from "express";
import cors from "cors";
import helmet from "helmet";
import morgan from "morgan";

import env from "./config/env.js";
import healthRoutes from "./routes/health.routes.js";
import authRoutes from "./routes/auth.routes.js";
import projectRoutes from "./routes/project.routes.js";
import taskRoutes from "./routes/task.routes.js";
import deploymentRoutes from "./routes/deployment.routes.js";
import activityRoutes from "./routes/activity.routes.js";
import dashboardRoutes from "./routes/dashboard.routes.js";
import teamMemberRoutes from "./routes/teamMember.routes.js";
import projectTeamRoutes from "./routes/projectTeam.routes.js";
import notFound from "./middleware/notFound.js";
import errorHandler from "./middleware/errorHandler.js";

const app = express();

// Security headers
app.use(helmet());

// Behind Render's proxy: use the real client IP / protocol
if (env.isProduction) app.set("trust proxy", 1);

// Allow only the frontend origin(s) from CLIENT_URL
app.use(
  cors({
    origin: env.clientUrls,
    credentials: true,
  })
);

// Parse JSON request bodies
app.use(express.json({ limit: "1mb" }));

// Request logging
app.use(morgan(env.isProduction ? "combined" : "dev"));

// Routes
app.use("/api/health", healthRoutes);
app.use("/api/auth", authRoutes);
app.use("/api/projects", projectRoutes);
app.use("/api/tasks", taskRoutes);
app.use("/api/deployments", deploymentRoutes);
app.use("/api/activities", activityRoutes);
app.use("/api/dashboard", dashboardRoutes);
app.use("/api/team-members", teamMemberRoutes);
app.use("/api/project-teams", projectTeamRoutes);

// 404 + error handling (must be last)
app.use(notFound);
app.use(errorHandler);

export default app;
