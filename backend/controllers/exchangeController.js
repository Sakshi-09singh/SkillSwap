import ExchangeRequest from "../models/ExchangeRequest.js";
import mongoose from "mongoose";
import User from "../models/User.js";
import createNotification from "../services/notificationService.js";
import { getPendingExchangePairKey } from "../services/matchingService.js";

export async function listExchanges(req, res) {
  const exchanges = await ExchangeRequest.find({
    $or: [{ requester: req.user._id }, { recipient: req.user._id }],
  })
    .populate("requester", "name avatarUrl")
    .populate("recipient", "name avatarUrl")
    .sort({ createdAt: -1 })
    .limit(100);

  return res.json({
    success: true,
    exchanges: exchanges.map((exchange) => ({
      ...exchange.toObject(),
      direction: exchange.recipient.id === req.user.id ? "incoming" : "outgoing",
    })),
  });
}

export async function createExchange(req, res) {
  const { recipientId, offeringSkill, wantedSkill, message = "" } = req.body || {};
  if (
    typeof recipientId !== "string" ||
    !mongoose.isValidObjectId(recipientId) ||
    typeof offeringSkill !== "string" ||
    typeof wantedSkill !== "string" ||
    typeof message !== "string" ||
    message.length > 500 ||
    recipientId === req.user.id
  ) {
    return res.status(400).json({ success: false, message: "Provide a valid user, skill pair, and message." });
  }

  const recipient = await User.findById(recipientId).select("name skillsToTeach skillsToLearn");
  if (!recipient) return res.status(404).json({ success: false, message: "User not found." });

  const senderOffers = req.user.skillsToTeach.some((skill) => skill.name.toLowerCase() === offeringSkill.toLowerCase());
  const senderWants = req.user.skillsToLearn.some((skill) => skill.name.toLowerCase() === wantedSkill.toLowerCase());
  const recipientOffers = recipient.skillsToTeach.some((skill) => skill.name.toLowerCase() === wantedSkill.toLowerCase());
  const recipientWants = recipient.skillsToLearn.some((skill) => skill.name.toLowerCase() === offeringSkill.toLowerCase());

  if (!senderOffers || !senderWants || !recipientOffers || !recipientWants) {
    return res.status(400).json({ success: false, message: "Exchange skills must form a reciprocal match." });
  }

  const pendingPairKey = getPendingExchangePairKey(
    req.user._id,
    recipient._id,
    offeringSkill,
    wantedSkill
  );
  const pendingRequests = await ExchangeRequest.find({
    status: "pending",
    $or: [
      { requester: req.user._id, recipient: recipient._id },
      { requester: recipient._id, recipient: req.user._id },
    ],
  })
    .select("requester recipient offeringSkill wantedSkill")
    .limit(20);
  const existing = pendingRequests.some((request) => (
    getPendingExchangePairKey(
      request.requester,
      request.recipient,
      request.offeringSkill,
      request.wantedSkill
    ) === pendingPairKey
  ));
  if (existing) {
    return res.status(409).json({ success: false, message: "You already have a pending request with this user." });
  }

  let exchange;
  try {
    exchange = await ExchangeRequest.create({
      requester: req.user._id,
      recipient: recipient._id,
      offeringSkill,
      wantedSkill,
      message: message.trim(),
      pendingPairKey,
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({ success: false, message: "A pending request for this skill exchange already exists." });
    }
    throw error;
  }
  await createNotification({
    recipient: recipient._id,
    actor: req.user._id,
    type: "request_received",
    message: `${req.user.name} wants to exchange ${offeringSkill} for ${wantedSkill}.`,
    relatedId: exchange._id,
  });

  return res.status(201).json({ success: true, exchange });
}

export async function updateExchangeStatus(req, res) {
  const { action } = req.body || {};
  if (!["accept", "reject", "cancel"].includes(action)) {
    return res.status(400).json({ success: false, message: "Choose accept, reject, or cancel." });
  }

  if (!mongoose.isValidObjectId(req.params.exchangeId)) {
    return res.status(400).json({ success: false, message: "Invalid exchange request ID." });
  }
  const exchange = await ExchangeRequest.findById(req.params.exchangeId);
  if (!exchange) return res.status(404).json({ success: false, message: "Exchange request not found." });
  if (exchange.status !== "pending") {
    return res.status(409).json({ success: false, message: "This request is no longer pending." });
  }

  const isRecipient = exchange.recipient.equals(req.user._id);
  const isRequester = exchange.requester.equals(req.user._id);
  if ((action === "cancel" && !isRequester) || (action !== "cancel" && !isRecipient)) {
    return res.status(403).json({ success: false, message: "You cannot update this request." });
  }

  const nextStatus = {
    accept: "accepted",
    reject: "rejected",
    cancel: "cancelled",
  }[action];
  const updatedExchange = await ExchangeRequest.findOneAndUpdate(
    { _id: exchange._id, status: "pending" },
    { $set: { status: nextStatus }, $unset: { pendingPairKey: 1 } },
    { new: true }
  );
  if (!updatedExchange) {
    return res.status(409).json({ success: false, message: "This request was already updated." });
  }

  if (action !== "cancel") {
    await createNotification({
      recipient: exchange.requester,
      actor: req.user._id,
      type: action === "accept" ? "request_accepted" : "request_rejected",
      message: `${req.user.name} ${action}ed your skill exchange request.`,
      relatedId: updatedExchange._id,
    });
  }

  return res.json({ success: true, exchange: updatedExchange });
}
