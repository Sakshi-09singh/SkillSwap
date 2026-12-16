import LearningSession from "../models/LearningSession.js";
import Review from "../models/Review.js";
import createNotification from "../services/notificationService.js";
import mongoose from "mongoose";

export async function listReceivedReviews(req, res) {
  const reviews = await Review.find({ recipient: req.user._id })
    .populate("author", "name avatarUrl")
    .populate("session", "title startsAt")
    .sort({ createdAt: -1 })
    .limit(100);
  const averageRating = reviews.length
    ? Math.round((reviews.reduce((sum, review) => sum + review.rating, 0) / reviews.length) * 10) / 10
    : 0;

  return res.json({ success: true, reviews, averageRating });
}

export async function listWrittenReviews(req, res) {
  const reviews = await Review.find({ author: req.user._id }).select("session");
  return res.json({ success: true, sessionIds: reviews.map((review) => review.session.toString()) });
}

export async function createReview(req, res) {
  const { sessionId, rating, comment = "" } = req.body || {};
  const numericRating = Number(rating);
  if (
    typeof sessionId !== "string" ||
    !mongoose.isValidObjectId(sessionId) ||
    !Number.isInteger(numericRating) ||
    numericRating < 1 ||
    numericRating > 5 ||
    typeof comment !== "string" ||
    comment.length > 1000
  ) {
    return res.status(400).json({ success: false, message: "Provide a completed session, a 1–5 rating, and a short comment." });
  }

  const session = await LearningSession.findOne({
    _id: sessionId,
    participants: req.user._id,
    status: "completed",
  });
  if (!session) return res.status(400).json({ success: false, message: "Reviews are available after a completed session." });

  const recipient = session.participants.find((participant) => !participant.equals(req.user._id));
  if (!recipient) return res.status(400).json({ success: false, message: "You cannot review yourself." });

  try {
    const review = await Review.create({
      session: session._id,
      author: req.user._id,
      recipient,
      rating: numericRating,
      comment: comment.trim(),
    });
    await createNotification({
      recipient,
      actor: req.user._id,
      type: "review_received",
      message: `${req.user.name} left you a ${numericRating}-star review.`,
      relatedId: review._id,
    });
    return res.status(201).json({ success: true, review });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({ success: false, message: "You already reviewed this session." });
    }
    throw error;
  }
}
