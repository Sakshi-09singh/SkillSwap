import bcrypt from "bcryptjs";
import Conversation from "../models/Conversation.js";
import ExchangeRequest from "../models/ExchangeRequest.js";
import LearningSession from "../models/LearningSession.js";
import Message from "../models/Message.js";
import Notification from "../models/Notification.js";
import RefreshToken from "../models/RefreshToken.js";
import Review from "../models/Review.js";
import UserReport from "../models/UserReport.js";
import User from "../models/User.js";
import { removeLocalAvatar } from "../services/avatarService.js";
import { disconnectUserSockets } from "../services/socketService.js";
import { clearSessionCookies, issueSessionCookies, revokeUserRefreshTokens } from "../services/sessionService.js";
import { serializeUser } from "../utils/profile.js";

export async function changePassword(req, res) {
  const { currentPassword, newPassword } = req.body || {};
  if (
    typeof currentPassword !== "string" ||
    typeof newPassword !== "string" ||
    newPassword.length < 8 ||
    Buffer.byteLength(newPassword, "utf8") > 72
  ) {
    return res.status(400).json({ success: false, message: "Enter your current password and a new password of 8–72 bytes." });
  }

  const user = await User.findById(req.user._id).select("+password +sessionVersion +role");
  if (!(await bcrypt.compare(currentPassword, user.password))) {
    return res.status(401).json({ success: false, message: "Current password is incorrect." });
  }

  user.password = newPassword;
  user.sessionVersion += 1;
  await user.save();
  await revokeUserRefreshTokens(user._id);
  disconnectUserSockets(req.app.get("io"), user._id);
  await issueSessionCookies(res, user);
  return res.json({ success: true, message: "Password updated.", user: serializeUser(user, true) });
}

export async function updateNotificationPreferences(req, res) {
  const preferences = req.body;
  const allowedFields = ["exchangeUpdates", "messages", "sessions", "reviews"];
  if (
    !preferences ||
    typeof preferences !== "object" ||
    Array.isArray(preferences) ||
    Object.keys(preferences).length === 0 ||
    Object.keys(preferences).some((field) => !allowedFields.includes(field)) ||
    Object.values(preferences).some((value) => typeof value !== "boolean")
  ) {
    return res.status(400).json({ success: false, message: "Provide valid notification preference settings." });
  }

  req.user.notificationPreferences = {
    ...req.user.notificationPreferences,
    ...preferences,
  };
  await req.user.save();
  return res.json({
    success: true,
    notificationPreferences: req.user.notificationPreferences,
  });
}

export async function deleteAccount(req, res) {
  const password = typeof req.body?.password === "string" ? req.body.password : "";
  const user = await User.findById(req.user._id).select("+password");
  if (!password || !(await bcrypt.compare(password, user.password))) {
    return res.status(401).json({ success: false, message: "Enter your password to delete your account." });
  }

  const userId = user._id;
  await Promise.all([
    ExchangeRequest.deleteMany({ $or: [{ requester: userId }, { recipient: userId }] }),
    LearningSession.deleteMany({ participants: userId }),
    Conversation.deleteMany({ members: userId }),
    Message.deleteMany({ $or: [{ sender: userId }, { recipient: userId }] }),
    Review.deleteMany({ $or: [{ author: userId }, { recipient: userId }] }),
    Notification.deleteMany({ $or: [{ recipient: userId }, { actor: userId }] }),
    RefreshToken.deleteMany({ user: userId }),
    UserReport.deleteMany({ $or: [{ reporter: userId }, { reportedUser: userId }] }),
  ]);
  await user.deleteOne();
  await removeLocalAvatar(user.avatarUrl);
  disconnectUserSockets(req.app.get("io"), userId);

  clearSessionCookies(res);
  return res.json({ success: true, message: "Account deleted." });
}
