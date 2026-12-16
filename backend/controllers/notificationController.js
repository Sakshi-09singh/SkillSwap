import Notification from "../models/Notification.js";
import mongoose from "mongoose";

export async function listNotifications(req, res) {
  const notifications = await Notification.find({ recipient: req.user._id })
    .populate("actor", "name avatarUrl")
    .sort({ createdAt: -1 })
    .limit(100);
  const unreadCount = notifications.filter((notification) => !notification.readAt).length;

  return res.json({ success: true, notifications, unreadCount });
}

export async function markNotificationsRead(req, res) {
  const notificationId = req.body?.notificationId;
  if (notificationId && !mongoose.isValidObjectId(notificationId)) {
    return res.status(400).json({ success: false, message: "Invalid notification ID." });
  }
  const filter = { recipient: req.user._id, readAt: null };
  if (notificationId) filter._id = notificationId;

  await Notification.updateMany(filter, { $set: { readAt: new Date() } });
  return res.json({ success: true, message: "Notifications marked as read." });
}
