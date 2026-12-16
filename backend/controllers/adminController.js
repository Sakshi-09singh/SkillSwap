import mongoose from "mongoose";
import ExchangeRequest from "../models/ExchangeRequest.js";
import LearningSession from "../models/LearningSession.js";
import User from "../models/User.js";
import UserReport from "../models/UserReport.js";
import { disconnectUserSockets } from "../services/socketService.js";
import { revokeUserRefreshTokens } from "../services/sessionService.js";

const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

function getPagination(query) {
  const page = query.page === undefined ? 1 : Number(query.page);
  const requestedPageSize = query.pageSize === undefined ? 25 : Number(query.pageSize);
  if (!Number.isInteger(page) || page < 1 || !Number.isInteger(requestedPageSize) || requestedPageSize < 1) {
    return null;
  }
  return { page, pageSize: Math.min(requestedPageSize, 50) };
}

export async function getAdminAnalytics(req, res) {
  const now = new Date();
  const [
    totalUsers,
    suspendedUsers,
    pendingExchanges,
    acceptedExchanges,
    upcomingSessions,
    pendingReports,
  ] = await Promise.all([
    User.countDocuments(),
    User.countDocuments({ isSuspended: true }),
    ExchangeRequest.countDocuments({ status: "pending" }),
    ExchangeRequest.countDocuments({ status: "accepted" }),
    LearningSession.countDocuments({ status: "scheduled", startsAt: { $gte: now } }),
    UserReport.countDocuments({ status: "pending" }),
  ]);

  return res.json({
    success: true,
    analytics: {
      totalUsers,
      activeUsers: totalUsers - suspendedUsers,
      suspendedUsers,
      pendingExchanges,
      acceptedExchanges,
      upcomingSessions,
      pendingReports,
    },
  });
}

export async function listAdminUsers(req, res) {
  const pagination = getPagination(req.query);
  if (!pagination) {
    return res.status(400).json({ success: false, message: "Page and page size must be positive whole numbers." });
  }
  const search = typeof req.query.search === "string" ? req.query.search.trim().slice(0, 80) : "";
  const filter = search
    ? { $or: [{ name: new RegExp(escapeRegex(search), "i") }, { email: new RegExp(escapeRegex(search), "i") }] }
    : {};
  const total = await User.countDocuments(filter);
  const totalPages = Math.ceil(total / pagination.pageSize);
  const users = pagination.page > totalPages ? [] : await User.find(filter)
    .select("name email role isSuspended createdAt")
    .sort({ createdAt: -1, _id: -1 })
    .skip((pagination.page - 1) * pagination.pageSize)
    .limit(pagination.pageSize);

  return res.json({
    success: true,
    users,
    pagination: { ...pagination, total, totalPages },
  });
}

export async function listAdminReports(req, res) {
  const pagination = getPagination(req.query);
  if (!pagination) {
    return res.status(400).json({ success: false, message: "Page and page size must be positive whole numbers." });
  }
  const validStatuses = ["pending", "reviewed", "resolved"];
  const status = typeof req.query.status === "string" ? req.query.status : "";
  if (status && !validStatuses.includes(status)) {
    return res.status(400).json({ success: false, message: "Choose a valid report status." });
  }

  const filter = status ? { status } : {};
  const total = await UserReport.countDocuments(filter);
  const totalPages = Math.ceil(total / pagination.pageSize);
  const reports = pagination.page > totalPages ? [] : await UserReport.find(filter)
    .populate("reporter", "name email")
    .populate("reportedUser", "name email isSuspended")
    .populate("moderatedBy", "name email")
    .sort({ createdAt: -1, _id: -1 })
    .skip((pagination.page - 1) * pagination.pageSize)
    .limit(pagination.pageSize);

  return res.json({
    success: true,
    reports,
    pagination: { ...pagination, total, totalPages },
  });
}

export async function updateAdminReport(req, res) {
  if (!mongoose.isValidObjectId(req.params.reportId)) {
    return res.status(400).json({ success: false, message: "Invalid report ID." });
  }
  const { status, moderationNote = "" } = req.body || {};
  if (
    !["reviewed", "resolved"].includes(status) ||
    typeof moderationNote !== "string" ||
    moderationNote.length > 1000
  ) {
    return res.status(400).json({ success: false, message: "Choose reviewed or resolved and provide a valid optional note." });
  }

  const report = await UserReport.findById(req.params.reportId);
  if (!report) return res.status(404).json({ success: false, message: "Report not found." });
  if (report.status === "resolved") {
    return res.status(409).json({ success: false, message: "Resolved reports cannot be changed." });
  }
  report.status = status;
  report.moderationNote = moderationNote.trim();
  report.moderatedBy = req.user._id;
  report.moderatedAt = new Date();
  await report.save();
  return res.json({ success: true, report });
}

export async function updateUserSuspension(req, res) {
  if (!mongoose.isValidObjectId(req.params.userId)) {
    return res.status(400).json({ success: false, message: "Invalid user ID." });
  }
  const { suspended } = req.body || {};
  if (typeof suspended !== "boolean") {
    return res.status(400).json({ success: false, message: "Suspended must be true or false." });
  }
  if (String(req.params.userId) === String(req.user._id)) {
    return res.status(400).json({ success: false, message: "You cannot suspend your own account." });
  }

  const user = await User.findById(req.params.userId).select("+role +sessionVersion");
  if (!user) return res.status(404).json({ success: false, message: "User not found." });
  if (user.role === "admin") {
    return res.status(403).json({ success: false, message: "Administrator accounts cannot be suspended here." });
  }

  if (user.isSuspended !== suspended) {
    user.isSuspended = suspended;
    user.sessionVersion += 1;
    await user.save();
    if (suspended) {
      await revokeUserRefreshTokens(user._id);
      disconnectUserSockets(req.app.get("io"), user._id);
    }
  }

  return res.json({
    success: true,
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
      isSuspended: user.isSuspended,
    },
  });
}
