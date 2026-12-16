import { Router } from "express";
import rateLimit from "express-rate-limit";
import {
  forgotPassword,
  getCurrentUser,
  login,
  logout,
  refreshSession,
  register,
  resetPassword,
} from "../controllers/authController.js";
import authenticate from "../middleware/authMiddleware.js";
import verifyRequestOrigin from "../middleware/verifyRequestOrigin.js";

const router = Router();
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: { success: false, message: "Too many attempts. Please try again later." },
});

router.use(verifyRequestOrigin);
router.post("/register", authLimiter, register);
router.post("/login", authLimiter, login);
router.post("/logout", logout);
router.post("/refresh", authLimiter, refreshSession);
router.get("/me", authenticate, getCurrentUser);
router.post("/forgot-password", authLimiter, forgotPassword);
router.post("/reset-password/:token", authLimiter, resetPassword);

export default router;
