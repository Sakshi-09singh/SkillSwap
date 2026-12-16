import { Router } from "express";
import authenticate from "../middleware/authMiddleware.js";
import uploadAvatar from "../middleware/uploadAvatar.js";
import { changePassword, deleteAccount, updateNotificationPreferences } from "../controllers/accountController.js";
import { getDashboard } from "../controllers/dashboardController.js";
import { createExchange, listExchanges, updateExchangeStatus } from "../controllers/exchangeController.js";
import { listConversations, listMessages, sendMessage, startConversation } from "../controllers/chatController.js";
import { discoverPeople, getMatches, getPerson } from "../controllers/peopleController.js";
import { getProfile, updateAvatar, updateProfile } from "../controllers/profileController.js";
import { createReview, listReceivedReviews, listWrittenReviews } from "../controllers/reviewController.js";
import { listNotifications, markNotificationsRead } from "../controllers/notificationController.js";
import { createUserReport } from "../controllers/reportController.js";
import { addUserSkill, getSkillCatalog, getUserSkills, removeUserSkill } from "../controllers/skillController.js";
import { createSession, listSessions, updateSession, updateSessionStatus } from "../controllers/sessionController.js";
import verifyRequestOrigin from "../middleware/verifyRequestOrigin.js";

const router = Router();

router.use(authenticate);
router.use(verifyRequestOrigin);

router.get("/dashboard", getDashboard);
router.get("/profile", getProfile);
router.patch("/profile", updateProfile);
router.post("/profile/avatar", uploadAvatar.single("avatar"), updateAvatar);

router.get("/skills", getSkillCatalog);
router.get("/skills/mine", getUserSkills);
router.post("/skills/:kind", addUserSkill);
router.delete("/skills/:kind/:name", removeUserSkill);

router.get("/users", discoverPeople);
router.get("/users/:userId", getPerson);
router.get("/matches", getMatches);

router.get("/exchanges", listExchanges);
router.post("/exchanges", createExchange);
router.patch("/exchanges/:exchangeId", updateExchangeStatus);

router.get("/sessions", listSessions);
router.post("/sessions", createSession);
router.patch("/sessions/:sessionId", updateSession);
router.patch("/sessions/:sessionId/status", updateSessionStatus);

router.get("/conversations", listConversations);
router.post("/conversations", startConversation);
router.get("/conversations/:conversationId/messages", listMessages);
router.post("/conversations/:conversationId/messages", sendMessage);

router.get("/reviews/received", listReceivedReviews);
router.get("/reviews/written", listWrittenReviews);
router.post("/reviews", createReview);

router.get("/notifications", listNotifications);
router.patch("/notifications/read", markNotificationsRead);
router.post("/reports", createUserReport);

router.post("/account/change-password", changePassword);
router.patch("/account/notification-preferences", updateNotificationPreferences);
router.delete("/account", deleteAccount);

export default router;
