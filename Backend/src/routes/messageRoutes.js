import { Router } from "express";
import { getMessages } from "../controllers/messageController.js";
import { requireAuth } from "../middleware/requireAuth.js";

const router = Router();

router.get("/", requireAuth, getMessages);

export default router;