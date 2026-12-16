import { Router } from "express";
import {
  getAdminAnalytics,
  listAdminReports,
  listAdminUsers,
  updateAdminReport,
  updateUserSuspension,
} from "../controllers/adminController.js";
import authenticate from "../middleware/authMiddleware.js";
import requireAdmin from "../middleware/requireAdmin.js";
import verifyRequestOrigin from "../middleware/verifyRequestOrigin.js";

const router = Router();

router.use(authenticate, requireAdmin, verifyRequestOrigin);
router.get("/analytics", getAdminAnalytics);
router.get("/users", listAdminUsers);
router.patch("/users/:userId/suspension", updateUserSuspension);
router.get("/reports", listAdminReports);
router.patch("/reports/:reportId", updateAdminReport);

export default router;
