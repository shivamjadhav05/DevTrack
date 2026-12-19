import { Router } from "express";
import { protect } from "../middleware/auth.js";
import validate from "../middleware/validate.js";
import {
  listTeamMembers,
  getTeamMember,
  createTeamMember,
  updateTeamMember,
  deleteTeamMember,
} from "../controllers/teamMember.controller.js";
import {
  validateTeamMemberCreate,
  validateTeamMemberUpdate,
} from "../validators/resource.validators.js";

const router = Router();

router.use(protect); // every team member route requires login

router.get("/", listTeamMembers);
router.post("/", validate(validateTeamMemberCreate), createTeamMember);
router.get("/:id", getTeamMember);
router.put("/:id", validate(validateTeamMemberUpdate), updateTeamMember);
router.delete("/:id", deleteTeamMember);

export default router;
