import ExchangeRequest from "../models/ExchangeRequest.js";
import LearningSession from "../models/LearningSession.js";
import mongoose from "mongoose";
import createNotification from "../services/notificationService.js";
import { findSessionConflict } from "../services/schedulingService.js";

const durationOptions = [30, 45, 60, 90];
const validFutureDate = (value) => {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) || date.getTime() < Date.now() + 5 * 60 * 1000
    ? null
    : date;
};

export async function listSessions(req, res) {
  const sessions = await LearningSession.find({ participants: req.user._id })
    .populate("participants", "name avatarUrl")
    .populate("exchange", "offeringSkill wantedSkill")
    .sort({ startsAt: 1 })
    .limit(100);

  return res.json({ success: true, sessions });
}

export async function createSession(req, res) {
  const { exchangeId, title, startsAt, durationMinutes = 60 } = req.body || {};
  const startDate = validFutureDate(startsAt);

  if (
    typeof title !== "string" ||
    title.trim().length < 2 ||
    title.trim().length > 120 ||
    !startDate ||
    !durationOptions.includes(Number(durationMinutes)) ||
    typeof exchangeId !== "string" ||
    !mongoose.isValidObjectId(exchangeId)
  ) {
    return res.status(400).json({ success: false, message: "Provide a title, future start time, and valid duration." });
  }

  const exchange = await ExchangeRequest.findById(exchangeId);
  if (
    !exchange ||
    exchange.status !== "accepted" ||
    (!exchange.requester.equals(req.user._id) && !exchange.recipient.equals(req.user._id))
  ) {
    return res.status(400).json({ success: false, message: "Choose an accepted exchange you belong to." });
  }

  const participants = [exchange.requester, exchange.recipient];
  if (await findSessionConflict(participants, startDate, Number(durationMinutes))) {
    return res.status(409).json({ success: false, message: "One or both participants already have a session at that time." });
  }

  const session = await LearningSession.create({
    exchange: exchange._id,
    participants,
    createdBy: req.user._id,
    title: title.trim(),
    startsAt: startDate,
    durationMinutes: Number(durationMinutes),
  });
  const otherParticipant = exchange.requester.equals(req.user._id) ? exchange.recipient : exchange.requester;
  await createNotification({
    recipient: otherParticipant,
    actor: req.user._id,
    type: "session_scheduled",
    message: `${req.user.name} scheduled "${session.title}".`,
    relatedId: session._id,
  });

  return res.status(201).json({ success: true, session });
}

export async function updateSession(req, res) {
  if (!mongoose.isValidObjectId(req.params.sessionId)) {
    return res.status(400).json({ success: false, message: "Invalid session ID." });
  }
  const session = await LearningSession.findOne({
    _id: req.params.sessionId,
    participants: req.user._id,
  });
  if (!session) return res.status(404).json({ success: false, message: "Session not found." });
  if (session.status !== "scheduled") {
    return res.status(409).json({ success: false, message: "Only scheduled sessions can be changed." });
  }

  const { title, startsAt, durationMinutes } = req.body || {};
  if (title !== undefined) {
    if (typeof title !== "string" || title.trim().length < 2 || title.trim().length > 120) {
      return res.status(400).json({ success: false, message: "Session title must be between 2 and 120 characters." });
    }
    session.title = title.trim();
  }
  if (startsAt !== undefined) {
    const startDate = validFutureDate(startsAt);
    if (!startDate) return res.status(400).json({ success: false, message: "Choose a future start time." });
    session.startsAt = startDate;
  }
  if (durationMinutes !== undefined) {
    if (!durationOptions.includes(Number(durationMinutes))) {
      return res.status(400).json({ success: false, message: "Choose a valid session duration." });
    }
    session.durationMinutes = Number(durationMinutes);
  }

  if (
    await findSessionConflict(
      session.participants,
      session.startsAt,
      session.durationMinutes,
      session._id
    )
  ) {
    return res.status(409).json({ success: false, message: "One or both participants already have a session at that time." });
  }

  await session.save();
  await Promise.all(session.participants
    .filter((participant) => !participant.equals(req.user._id))
    .map((recipient) => createNotification({
      recipient,
      actor: req.user._id,
      type: "session_scheduled",
      message: `${req.user.name} updated "${session.title}".`,
      relatedId: session._id,
    })));

  return res.json({ success: true, session });
}

export async function updateSessionStatus(req, res) {
  const { action } = req.body || {};
  if (!["cancel", "complete"].includes(action)) {
    return res.status(400).json({ success: false, message: "Choose cancel or complete." });
  }
  if (!mongoose.isValidObjectId(req.params.sessionId)) {
    return res.status(400).json({ success: false, message: "Invalid session ID." });
  }

  const session = await LearningSession.findOne({
    _id: req.params.sessionId,
    participants: req.user._id,
  });
  if (!session) return res.status(404).json({ success: false, message: "Session not found." });
  if (session.status !== "scheduled") {
    return res.status(409).json({ success: false, message: "This session is already closed." });
  }
  const endsAt = session.startsAt.getTime() + session.durationMinutes * 60 * 1000;
  if (action === "complete" && Date.now() < endsAt) {
    return res.status(400).json({ success: false, message: "A session can be completed after its scheduled end time." });
  }

  session.status = action === "cancel" ? "cancelled" : "completed";
  await session.save();

  const otherParticipants = session.participants.filter((participant) => !participant.equals(req.user._id));
  await Promise.all(otherParticipants.map((recipient) => createNotification({
    recipient,
    actor: req.user._id,
    type: action === "cancel" ? "session_cancelled" : "session_completed",
    message: `${req.user.name} ${action === "cancel" ? "cancelled" : "completed"} "${session.title}".`,
    relatedId: session._id,
  })));

  return res.json({ success: true, session });
}
