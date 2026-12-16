import Notification from "../models/Notification.js";
import User from "../models/User.js";

const preferenceForType = {
  request_received: "exchangeUpdates",
  request_accepted: "exchangeUpdates",
  request_rejected: "exchangeUpdates",
  message_received: "messages",
  session_scheduled: "sessions",
  session_cancelled: "sessions",
  session_completed: "sessions",
  session_reminder: "sessions",
  review_received: "reviews",
};

export default async function createNotification({ recipient, actor = null, type, message, relatedId = null }) {
  const preference = preferenceForType[type];
  if (preference) {
    const user = await User.findById(recipient).select("notificationPreferences");
    if (!user?.notificationPreferences?.[preference]) return null;
  }
  return Notification.create({ recipient, actor, type, message, relatedId });
}
