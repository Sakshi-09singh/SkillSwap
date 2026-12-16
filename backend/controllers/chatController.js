import Conversation from "../models/Conversation.js";
import Message from "../models/Message.js";
import User from "../models/User.js";
import mongoose from "mongoose";
import createNotification from "../services/notificationService.js";

export async function listConversations(req, res) {
  const conversations = await Conversation.find({ members: req.user._id })
    .populate("members", "name avatarUrl")
    .sort({ lastMessageAt: -1 })
    .limit(100);

  const items = await Promise.all(conversations.map(async (conversation) => {
    const unreadCount = await Message.countDocuments({
      conversation: conversation._id,
      recipient: req.user._id,
      readAt: null,
    });

    return { ...conversation.toObject(), unreadCount };
  }));

  return res.json({ success: true, conversations: items });
}

export async function startConversation(req, res) {
  const { userId } = req.body || {};
  if (typeof userId !== "string" || !mongoose.isValidObjectId(userId) || userId === req.user.id) {
    return res.status(400).json({ success: false, message: "Choose another user to message." });
  }

  const otherUser = await User.findById(userId).select("_id");
  if (!otherUser) return res.status(404).json({ success: false, message: "User not found." });

  const members = [req.user.id, otherUser.id].sort();
  const pairKey = members.join(":");
  const conversation = await Conversation.findOneAndUpdate(
    { pairKey },
    { $setOnInsert: { pairKey, members } },
    { new: true, upsert: true, setDefaultsOnInsert: true }
  ).populate("members", "name avatarUrl");

  return res.status(200).json({ success: true, conversation });
}

export async function listMessages(req, res) {
  if (!mongoose.isValidObjectId(req.params.conversationId)) {
    return res.status(400).json({ success: false, message: "Invalid conversation ID." });
  }
  const conversation = await Conversation.findOne({
    _id: req.params.conversationId,
    members: req.user._id,
  });
  if (!conversation) return res.status(404).json({ success: false, message: "Conversation not found." });

  await Message.updateMany(
    { conversation: conversation._id, recipient: req.user._id, readAt: null },
    { $set: { readAt: new Date() } }
  );
  const messages = await Message.find({ conversation: conversation._id })
    .populate("sender", "name avatarUrl")
    .sort({ createdAt: 1 })
    .limit(200);

  return res.json({ success: true, messages });
}

export async function sendMessage(req, res) {
  const body = typeof req.body?.body === "string" ? req.body.body.trim() : "";
  if (!body || body.length > 4000) {
    return res.status(400).json({ success: false, message: "Message must be between 1 and 4000 characters." });
  }
  if (!mongoose.isValidObjectId(req.params.conversationId)) {
    return res.status(400).json({ success: false, message: "Invalid conversation ID." });
  }

  const conversation = await Conversation.findOne({
    _id: req.params.conversationId,
    members: req.user._id,
  });
  if (!conversation) return res.status(404).json({ success: false, message: "Conversation not found." });

  const recipient = conversation.members.find((member) => !member.equals(req.user._id));
  if (!recipient) return res.status(409).json({ success: false, message: "Conversation has no recipient." });

  const message = await Message.create({
    conversation: conversation._id,
    sender: req.user._id,
    recipient,
    body,
  });
  conversation.lastMessage = body;
  conversation.lastMessageAt = message.createdAt;
  await conversation.save();

  await createNotification({
    recipient,
    actor: req.user._id,
    type: "message_received",
    message: `${req.user.name} sent you a message.`,
    relatedId: conversation._id,
  });
  const io = req.app.get("io");
  const event = { conversationId: conversation._id.toString() };
  io?.to(`user:${recipient}`).emit("message:new", event);
  io?.to(`user:${req.user.id}`).emit("message:new", event);

  return res.status(201).json({ success: true, message });
}
