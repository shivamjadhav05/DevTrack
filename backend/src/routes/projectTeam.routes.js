import { Router } from "express";
import { protect } from "../middleware/auth.js";
import validate from "../middleware/validate.js";
import {
  listProjectTeams,
  getTeamWorkload,
  getProjectTeam,
  addProjectMember,
  updateProjectMemberRole,
  removeProjectMember,
  setProjectManager,
  clearProjectManager,
} from "../controllers/projectTeam.controller.js";
import {
  validateProjectMemberAdd,
  validateProjectMemberRole,
  validateProjectManager,
} from "../validators/resource.validators.js";

const router = Router();

router.use(protect); // every project team route requires login

router.get("/", listProjectTeams);
router.get("/workload", getTeamWorkload); // before "/:projectId"
router.get("/:projectId", getProjectTeam);

router.post("/:projectId/members", validate(validateProjectMemberAdd), addProjectMember);
router.patch("/:projectId/members/:memberId", validate(validateProjectMemberRole), updateProjectMemberRole);
router.delete("/:projectId/members/:memberId", removeProjectMember);

router.put("/:projectId/manager", validate(validateProjectManager), setProjectManager);
router.delete("/:projectId/manager", clearProjectManager);

export default router;
