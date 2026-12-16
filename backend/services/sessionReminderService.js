import LearningSession from "../models/LearningSession.js";
import createNotification from "./notificationService.js";

export async function sendUpcomingSessionReminders() {
  const now = new Date();
  const cutoff = new Date(now.getTime() + 24 * 60 * 60 * 1000);
  const sessions = await LearningSession.find({
    status: "scheduled",
    startsAt: { $gte: now, $lte: cutoff },
    reminderSentAt: null,
  });

  for (const session of sessions) {
    const claimed = await LearningSession.updateOne(
      { _id: session._id, reminderSentAt: null },
      { $set: { reminderSentAt: new Date() } }
    );
    if (claimed.modifiedCount !== 1) continue;

    await Promise.all(session.participants.map((recipient) => createNotification({
      recipient,
      type: "session_reminder",
      message: `"${session.title}" starts within 24 hours.`,
      relatedId: session._id,
    })));
  }
}
