import { Router } from "express";
import { authenticate } from "../../middlewares/auth.middleware.js";
import { authLimiter } from "../../middlewares/rateLimit.middleware.js";
import { asyncHandler } from "../../utils/asyncHandler.js";
import * as controller from "./auth.controller.js";

const router = Router();

router.post("/register", authLimiter, asyncHandler(controller.register));
router.post("/login", authLimiter, asyncHandler(controller.login));
router.get("/me", authenticate, asyncHandler(controller.me));
router.post("/logout", authenticate, asyncHandler(controller.logout));

export default router;
