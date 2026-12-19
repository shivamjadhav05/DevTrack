import { Router } from "express";
import { protect } from "../middleware/auth.js";
import validate from "../middleware/validate.js";
import {
  listTasks,
  getTask,
  createTask,
  updateTask,
  updateTaskStatus,
  deleteTask,
} from "../controllers/task.controller.js";
import {
  validateTaskCreate,
  validateTaskUpdate,
  validateTaskStatus,
} from "../validators/resource.validators.js";

const router = Router();

router.use(protect); // every task route requires login

router.get("/", listTasks);
router.post("/", validate(validateTaskCreate), createTask);
router.get("/:id", getTask);
router.put("/:id", validate(validateTaskUpdate), updateTask);
router.patch("/:id/status", validate(validateTaskStatus), updateTaskStatus);
router.delete("/:id", deleteTask);

export default router;
