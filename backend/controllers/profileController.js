import { removeLocalAvatar } from "../services/avatarService.js";
import { serializeUser } from "../utils/profile.js";

const allowedProfileFields = ["name", "bio", "location", "education", "profession"];
const allowedDays = new Set(["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"]);
const timePattern = /^([01]\d|2[0-3]):[0-5]\d$/;

export async function getProfile(req, res) {
  return res.json({ success: true, user: serializeUser(req.user, true) });
}

export async function updateProfile(req, res) {
  const body = req.body && typeof req.body === "object" ? req.body : {};

  for (const field of allowedProfileFields) {
    if (!(field in body)) continue;
    if (typeof body[field] !== "string") {
      return res.status(400).json({ success: false, message: `${field} must be text.` });
    }

    const value = body[field].trim();
    const maxLength = field === "bio" ? 500 : field === "name" ? 80 : field === "location" ? 120 : 160;
    if (value.length > maxLength || (field === "name" && value.length < 2)) {
      return res.status(400).json({ success: false, message: `${field} is not valid.` });
    }
    req.user[field] = value;
  }

  if (body.availability !== undefined) {
    if (!Array.isArray(body.availability) || body.availability.length > 14) {
      return res.status(400).json({ success: false, message: "Availability must contain no more than 14 time slots." });
    }
    for (const slot of body.availability) {
      if (
        !slot ||
        !allowedDays.has(slot.day) ||
        !timePattern.test(slot.startTime) ||
        !timePattern.test(slot.endTime) ||
        slot.startTime >= slot.endTime
      ) {
        return res.status(400).json({ success: false, message: "Each availability slot needs a valid day and time range." });
      }
    }
    req.user.availability = body.availability;
  }

  if (body.learningPreferences !== undefined) {
    const preferences = body.learningPreferences;
    if (
      !preferences ||
      !["online", "in-person", "either"].includes(preferences.format) ||
      ![30, 45, 60, 90].includes(Number(preferences.sessionDurationMinutes)) ||
      (preferences.timeZone !== undefined && (typeof preferences.timeZone !== "string" || preferences.timeZone.length > 60)) ||
      !Array.isArray(preferences.languages) ||
      preferences.languages.some((language) => typeof language !== "string" || language.length > 40)
    ) {
      return res.status(400).json({ success: false, message: "Learning preferences are invalid." });
    }
    req.user.learningPreferences = {
      format: preferences.format,
      sessionDurationMinutes: Number(preferences.sessionDurationMinutes),
      timeZone: preferences.timeZone || "UTC",
      languages: [...new Set(preferences.languages.map((language) => language.trim()).filter(Boolean))].slice(0, 10),
    };
  }

  await req.user.save();
  return res.json({ success: true, user: serializeUser(req.user, true) });
}

export async function updateAvatar(req, res) {
  if (!req.file) {
    return res.status(400).json({ success: false, message: "Choose an image to upload." });
  }

  const previousAvatar = req.user.avatarUrl;
  req.user.avatarUrl = `/uploads/${req.file.filename}`;
  await req.user.save();

  await removeLocalAvatar(previousAvatar);

  return res.json({ success: true, user: serializeUser(req.user, true) });
}
