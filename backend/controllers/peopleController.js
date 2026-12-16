import User from "../models/User.js";
import mongoose from "mongoose";
import { getReciprocalMatch } from "../services/matchingService.js";
import { serializeUser } from "../utils/profile.js";

const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

export async function discoverPeople(req, res) {
  const search = typeof req.query.search === "string" ? req.query.search.trim().slice(0, 80) : "";
  const category = typeof req.query.category === "string" ? req.query.category : "";
  const level = typeof req.query.level === "string" ? req.query.level : "";
  const requestedPage = req.query.page === undefined ? 1 : Number(req.query.page);
  const requestedPageSize = req.query.pageSize === undefined ? 12 : Number(req.query.pageSize);
  if (
    !Number.isInteger(requestedPage) ||
    requestedPage < 1 ||
    !Number.isInteger(requestedPageSize) ||
    requestedPageSize < 1
  ) {
    return res.status(400).json({ success: false, message: "Page and page size must be positive whole numbers." });
  }
  const pageSize = Math.min(requestedPageSize, 50);
  const clauses = [];

  if (search) {
    const pattern = new RegExp(escapeRegex(search), "i");
    clauses.push({
      $or: [
        { name: pattern },
        { bio: pattern },
        { "skillsToTeach.name": pattern },
        { "skillsToLearn.name": pattern },
      ],
    });
  }
  if (category && category !== "All") {
    clauses.push({
      $or: [
        { "skillsToTeach.category": category },
        { "skillsToLearn.category": category },
      ],
    });
  }
  if (level && ["Beginner", "Intermediate", "Advanced"].includes(level)) {
    clauses.push({
      $or: [
        { "skillsToTeach.level": level },
        { "skillsToLearn.level": level },
      ],
    });
  }

  const filter = { $and: [{ _id: { $ne: req.user._id } }, ...clauses] };
  const total = await User.countDocuments(filter);
  const totalPages = Math.ceil(total / pageSize);
  const users = requestedPage > totalPages ? [] : await User.find(filter)
      .select("name bio location profession avatarUrl skillsToTeach skillsToLearn")
      .sort({ createdAt: -1, _id: -1 })
      .skip((requestedPage - 1) * pageSize)
      .limit(pageSize);

  return res.json({
    success: true,
    users: users.map((user) => serializeUser(user)),
    pagination: {
      page: requestedPage,
      pageSize,
      total,
      totalPages,
    },
  });
}

export async function getPerson(req, res) {
  if (!mongoose.isValidObjectId(req.params.userId)) {
    return res.status(400).json({ success: false, message: "Invalid profile ID." });
  }
  const user = await User.findById(req.params.userId)
    .select("name bio location education profession avatarUrl skillsToTeach skillsToLearn availability learningPreferences");

  if (!user) return res.status(404).json({ success: false, message: "Profile not found." });
  return res.json({ success: true, user: serializeUser(user) });
}

export async function getMatches(req, res) {
  const teachNames = req.user.skillsToTeach.map((skill) => skill.name);
  const learnNames = req.user.skillsToLearn.map((skill) => skill.name);
  if (teachNames.length === 0 || learnNames.length === 0) {
    return res.json({ success: true, matches: [] });
  }

  const candidates = await User.find({
    _id: { $ne: req.user._id },
    $or: [
      { "skillsToTeach.name": { $in: learnNames } },
      { "skillsToLearn.name": { $in: teachNames } },
    ],
  })
    .select("name bio location profession avatarUrl skillsToTeach skillsToLearn")
    .limit(100);

  const matches = candidates
    .map((candidate) => getReciprocalMatch(req.user, candidate))
    .filter(Boolean)
    .sort((a, b) => b.compatibility - a.compatibility)
    .slice(0, 20)
    .map((match) => ({ ...match, user: serializeUser(match.user) }));

  return res.json({ success: true, matches });
}
