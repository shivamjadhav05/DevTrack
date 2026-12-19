import { Router } from "express";
import { protect } from "../middleware/auth.js";
import { listActivities } from "../controllers/activity.controller.js";

const router = Router();

// Read-only: activities are created by the server when projects, tasks
// and deployments change, never directly by the client.
router.get("/", protect, listActivities);

export default router;
