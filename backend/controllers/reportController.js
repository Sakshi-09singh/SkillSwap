import mongoose from "mongoose";
import User from "../models/User.js";
import UserReport from "../models/UserReport.js";

const reportReasons = new Set(["harassment", "spam", "inappropriate-content", "impersonation", "other"]);

export async function createUserReport(req, res) {
  const { userId, reason, details = "" } = req.body || {};
  if (
    typeof userId !== "string" ||
    !mongoose.isValidObjectId(userId) ||
    userId === req.user.id ||
    !reportReasons.has(reason) ||
    typeof details !== "string" ||
    details.length > 1000
  ) {
    return res.status(400).json({ success: false, message: "Provide a valid profile, reason, and optional details." });
  }

  const reportedUser = await User.exists({ _id: userId });
  if (!reportedUser) return res.status(404).json({ success: false, message: "Profile not found." });

  const existing = await UserReport.findOne({
    reporter: req.user._id,
    reportedUser: userId,
    status: "pending",
  });
  if (existing) return res.status(409).json({ success: false, message: "You already reported this profile." });

  await UserReport.create({
    reporter: req.user._id,
    reportedUser: userId,
    reason,
    details: details.trim(),
  });
  return res.status(201).json({ success: true, message: "Report received. Thank you for helping keep SkillSwap safe." });
}
