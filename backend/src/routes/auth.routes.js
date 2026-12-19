import { Router } from "express";
import { register, login, getMe } from "../controllers/auth.controller.js";
import { protect } from "../middleware/auth.js";
import validate from "../middleware/validate.js";
import { validateRegister, validateLogin } from "../validators/auth.validators.js";

const router = Router();

router.post("/register", validate(validateRegister), register);
router.post("/login", validate(validateLogin), login);
router.get("/me", protect, getMe);

export default router;
