import { Router } from "express";
import mongoose from "mongoose";

const router = Router();

const DB_STATES = {
  0: "disconnected",
  1: "connected",
  2: "connecting",
  3: "disconnecting",
};

// GET /api/health
router.get("/", (req, res) => {
  const db = DB_STATES[mongoose.connection.readyState] || "unknown";

  res.status(db === "connected" ? 200 : 503).json({
    status: db === "connected" ? "ok" : "degraded",
    db,
    uptime: Math.round(process.uptime()),
    timestamp: new Date().toISOString(),
  });
});

export default router;
