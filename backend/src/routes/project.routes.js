import { Router } from "express";
import { protect } from "../middleware/auth.js";
import validate from "../middleware/validate.js";
import {
  listProjects,
  getProject,
  createProject,
  updateProject,
  deleteProject,
} from "../controllers/project.controller.js";
import {
  validateProjectCreate,
  validateProjectUpdate,
} from "../validators/resource.validators.js";

const router = Router();

router.use(protect); // every project route requires login

router.get("/", listProjects);
router.post("/", validate(validateProjectCreate), createProject);
router.get("/:id", getProject);
router.put("/:id", validate(validateProjectUpdate), updateProject);
router.delete("/:id", deleteProject);

export default router;
