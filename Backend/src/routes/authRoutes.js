import { Router } from "express";
import { signup, login, getMe, logout,updateAvatar, } from "../controllers/AuthController.js";
import { requireAuth } from "../middleware/requireAuth.js";

const router = Router();

router.post("/signup", signup);
router.post("/login", login);
router.get("/me", requireAuth, getMe);
router.post("/logout", logout);
router.patch("/avatar", requireAuth, updateAvatar);

export default router;
