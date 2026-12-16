import { createHash, randomBytes } from "node:crypto";
import User from "../models/User.js";
import RefreshToken from "../models/RefreshToken.js";
import { REFRESH_COOKIE, getJwtSecret } from "../utils/auth.js";
import { assertEmailConfigured, sendPasswordResetEmail } from "../services/emailService.js";
import { disconnectUserSockets } from "../services/socketService.js";
import {
  clearSessionCookies,
  hashRefreshToken,
  issueSessionCookies,
  revokeRefreshFamily,
  revokeUserRefreshTokens,
} from "../services/sessionService.js";
import { serializeUser } from "../utils/profile.js";

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const requestBody = (req) => (
  req.body && typeof req.body === "object" ? req.body : {}
);

function sendValidationError(res, message) {
  return res.status(400).json({ success: false, message });
}

export async function register(req, res) {
  const body = requestBody(req);
  const name = typeof body.name === "string" ? body.name.trim() : "";
  const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
  const password = typeof body.password === "string" ? body.password : "";

  if (name.length < 2 || name.length > 80) {
    return sendValidationError(res, "Name must be between 2 and 80 characters.");
  }
  if (!emailPattern.test(email) || email.length > 254) {
    return sendValidationError(res, "Enter a valid email address.");
  }
  if (password.length < 8 || Buffer.byteLength(password, "utf8") > 72) {
    return sendValidationError(res, "Password must be at least 8 characters and no more than 72 bytes.");
  }

  getJwtSecret();

  try {
    const user = await User.create({ name, email, password });
    await issueSessionCookies(res, user);
    return res.status(201).json({ success: true, user: serializeUser(user, true) });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({ success: false, message: "An account with this email already exists." });
    }
    throw error;
  }
}

export async function login(req, res) {
  const body = requestBody(req);
  const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
  const password = typeof body.password === "string" ? body.password : "";

  if (!emailPattern.test(email) || !password) {
    return sendValidationError(res, "Enter a valid email address and password.");
  }

  getJwtSecret();

  const user = await User.findOne({ email }).select("+password +sessionVersion +role");
  if (!user || !(await user.comparePassword(password))) {
    return res.status(401).json({ success: false, message: "Email or password is incorrect." });
  }
  if (user.isSuspended) {
    return res.status(403).json({ success: false, message: "This account is currently suspended." });
  }

  await issueSessionCookies(res, user);
  return res.json({ success: true, user: serializeUser(user, true) });
}

export async function logout(req, res) {
  const token = req.cookies?.[REFRESH_COOKIE];
  if (token) {
    const revoked = await RefreshToken.findOneAndUpdate(
      { tokenHash: hashRefreshToken(token), revokedAt: null },
      { $set: { revokedAt: new Date() } },
      { new: true }
    );
    if (revoked) disconnectUserSockets(req.app.get("io"), revoked.user);
  }
  clearSessionCookies(res);
  return res.json({ success: true, message: "You have been logged out." });
}

export async function refreshSession(req, res) {
  const token = req.cookies?.[REFRESH_COOKIE];
  if (!token) {
    clearSessionCookies(res);
    return res.status(401).json({ success: false, message: "Your session has expired. Please log in again." });
  }

  const storedToken = await RefreshToken.findOne({ tokenHash: hashRefreshToken(token) });
  if (!storedToken) {
    clearSessionCookies(res);
    return res.status(401).json({ success: false, message: "Your session has expired. Please log in again." });
  }

  if (storedToken.revokedAt) {
    await revokeRefreshFamily(storedToken.familyId);
    clearSessionCookies(res);
    return res.status(401).json({ success: false, message: "This refresh token has already been used. Please log in again." });
  }

  const now = new Date();
  const user = await User.findById(storedToken.user).select("+sessionVersion +role");
  if (
    !user ||
    user.isSuspended ||
    user.sessionVersion !== storedToken.sessionVersion ||
    storedToken.expiresAt <= now
  ) {
    await revokeRefreshFamily(storedToken.familyId);
    clearSessionCookies(res);
    return res.status(401).json({ success: false, message: "Your session has expired. Please log in again." });
  }

  const claimedToken = await RefreshToken.findOneAndUpdate(
    { _id: storedToken._id, revokedAt: null, expiresAt: { $gt: now } },
    { $set: { revokedAt: now } },
    { new: true }
  );
  if (!claimedToken) {
    await revokeRefreshFamily(storedToken.familyId);
    clearSessionCookies(res);
    return res.status(401).json({ success: false, message: "This refresh token has already been used. Please log in again." });
  }

  await issueSessionCookies(res, user, storedToken.familyId);
  return res.json({ success: true, user: serializeUser(user, true) });
}

export async function getCurrentUser(req, res) {
  return res.json({ success: true, user: serializeUser(req.user, true) });
}

export async function forgotPassword(req, res) {
  const body = requestBody(req);
  const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";

  if (!emailPattern.test(email) || email.length > 254) {
    return sendValidationError(res, "Enter a valid email address.");
  }

  try {
    assertEmailConfigured();
  } catch (error) {
    error.statusCode = 503;
    throw error;
  }

  const user = await User.findOne({ email });
  if (!user) {
    return res.json({
      success: true,
      message: "If an account exists for that email, a reset link has been sent.",
    });
  }

  const resetToken = randomBytes(32).toString("hex");
  user.passwordResetToken = createHash("sha256").update(resetToken).digest("hex");
  user.passwordResetExpires = new Date(Date.now() + 60 * 60 * 1000);
  await user.save();

  const resetUrl = `${process.env.CLIENT_URL.replace(/\/$/, "")}/reset-password/${resetToken}`;
  try {
    await sendPasswordResetEmail(user.email, resetUrl);
  } catch (error) {
    user.passwordResetToken = undefined;
    user.passwordResetExpires = undefined;
    await user.save();
    error.statusCode = 503;
    throw error;
  }

  return res.json({
    success: true,
    message: "If an account exists for that email, a reset link has been sent.",
  });
}

export async function resetPassword(req, res) {
  const body = requestBody(req);
  const password = typeof body.password === "string" ? body.password : "";

  if (password.length < 8 || Buffer.byteLength(password, "utf8") > 72) {
    return sendValidationError(res, "Password must be at least 8 characters and no more than 72 bytes.");
  }
  if (!/^[a-f0-9]{64}$/i.test(req.params.token)) {
    return res.status(400).json({ success: false, message: "This reset link is invalid or has expired." });
  }

  const resetToken = createHash("sha256").update(req.params.token).digest("hex");
  const user = await User.findOne({
    passwordResetToken: resetToken,
    passwordResetExpires: { $gt: new Date() },
  }).select("+passwordResetToken +passwordResetExpires +sessionVersion");

  if (!user) {
    return res.status(400).json({ success: false, message: "This reset link is invalid or has expired." });
  }

  user.password = password;
  user.passwordResetToken = undefined;
  user.passwordResetExpires = undefined;
  user.sessionVersion += 1;
  await user.save();
  await revokeUserRefreshTokens(user._id);
  disconnectUserSockets(req.app.get("io"), user._id);

  return res.json({ success: true, message: "Password reset successfully. Please log in." });
}
