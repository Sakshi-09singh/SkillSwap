import ExchangeRequest from "../models/ExchangeRequest.js";
import LearningSession from "../models/LearningSession.js";
import Notification from "../models/Notification.js";
import User from "../models/User.js";
import { getReciprocalMatch } from "../services/matchingService.js";
import { serializeUser } from "../utils/profile.js";

export async function getDashboard(req, res) {
  const [incomingRequests, upcomingSessions, notifications, unreadNotifications, candidates] = await Promise.all([
    ExchangeRequest.countDocuments({ recipient: req.user._id, status: "pending" }),
    LearningSession.find({
      participants: req.user._id,
      status: "scheduled",
      startsAt: { $gte: new Date() },
    })
      .populate("participants", "name avatarUrl")
      .sort({ startsAt: 1 })
      .limit(5),
    Notification.find({ recipient: req.user._id })
      .populate("actor", "name avatarUrl")
      .sort({ createdAt: -1 })
      .limit(5),
    Notification.countDocuments({ recipient: req.user._id, readAt: null }),
    User.find({
      _id: { $ne: req.user._id },
      $or: [
        { "skillsToTeach.name": { $in: req.user.skillsToLearn.map((skill) => skill.name) } },
        { "skillsToLearn.name": { $in: req.user.skillsToTeach.map((skill) => skill.name) } },
      ],
    })
      .select("name bio location profession avatarUrl skillsToTeach skillsToLearn")
      .limit(100),
  ]);

  const matches = candidates
    .map((candidate) => getReciprocalMatch(req.user, candidate))
    .filter(Boolean)
    .sort((a, b) => b.compatibility - a.compatibility)
    .slice(0, 4)
    .map((match) => ({ ...match, user: serializeUser(match.user) }));

  return res.json({
    success: true,
    dashboard: {
      user: serializeUser(req.user, true),
      stats: {
        teachingSkills: req.user.skillsToTeach.length,
        learningSkills: req.user.skillsToLearn.length,
        incomingRequests,
        unreadNotifications,
      },
      matches,
      upcomingSessions,
      recentActivity: notifications,
    },
  });
}
