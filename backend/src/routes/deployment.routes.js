import { Router } from "express";
import { protect } from "../middleware/auth.js";
import validate from "../middleware/validate.js";
import {
  listDeployments,
  getDeployment,
  createDeployment,
  updateDeployment,
  deleteDeployment,
} from "../controllers/deployment.controller.js";
import {
  validateDeploymentCreate,
  validateDeploymentUpdate,
} from "../validators/resource.validators.js";

const router = Router();

router.use(protect); // every deployment route requires login

router.get("/", listDeployments);
router.post("/", validate(validateDeploymentCreate), createDeployment);
router.get("/:id", getDeployment);
router.put("/:id", validate(validateDeploymentUpdate), updateDeployment);
router.delete("/:id", deleteDeployment);

export default router;
