import { Activity } from "../models/index.js";

const DEFAULT_LIMIT = 50;
const MAX_LIMIT = 100;

const toPositiveInt = (value, fallback) => {
  const n = Number.parseInt(value, 10);
  return Number.isInteger(n) && n > 0 ? n : fallback;
};

// GET /api/activities?page=1&limit=50  (newest first)
export async function listActivities(req, res) {
  const owner = req.user._id;
  const limit = Math.min(toPositiveInt(req.query.limit, DEFAULT_LIMIT), MAX_LIMIT);
  const page = toPositiveInt(req.query.page, 1);

  const [activities, total] = await Promise.all([
    Activity.find({ owner })
      .sort({ createdAt: -1, _id: -1 })
      .skip((page - 1) * limit)
      .limit(limit),
    Activity.countDocuments({ owner }),
  ]);

  res.json({
    success: true,
    count: activities.length,
    total,
    page,
    pages: Math.ceil(total / limit),
    activities,
  });
}
