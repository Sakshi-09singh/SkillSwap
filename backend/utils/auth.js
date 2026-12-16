import jwt from "jsonwebtoken";
import { createHash, randomBytes } from "node:crypto";

export const ACCESS_COOKIE = "skillswap_access";
export const REFRESH_COOKIE = "skillswap_refresh";
export const LEGACY_AUTH_COOKIE = "skillswap_session";
export const ACCESS_MAX_AGE = 15 * 60 * 1000;
export const SESSION_MAX_AGE = 7 * 24 * 60 * 60 * 1000;

export function getJwtSecret() {
  const secret = process.env.JWT_ACCESS_SECRET;

  if (!secret || secret.startsWith("replace-with-") || secret.startsWith("YOUR_")) {
    throw new Error("Set JWT_ACCESS_SECRET to a long, random value in backend/.env.");
  }

  return secret;
}

export function createSessionToken(user) {
  return jwt.sign(
    { version: user.sessionVersion ?? 0 },
    getJwtSecret(),
    { subject: user.id, expiresIn: "15m" }
  );
}

export function createRefreshToken() {
  return randomBytes(48).toString("base64url");
}

export function hashRefreshToken(token) {
  return createHash("sha256").update(token).digest("hex");
}

function baseCookieOptions() {
  const secure = process.env.NODE_ENV === "production";
  return {
    httpOnly: true,
    secure,
    sameSite: secure ? "none" : "lax",
    path: "/",
  };
}

export function accessCookieOptions() {
  return { ...baseCookieOptions(), maxAge: ACCESS_MAX_AGE };
}

export function refreshCookieOptions() {
  return { ...baseCookieOptions(), maxAge: SESSION_MAX_AGE };
}

export function clearSessionCookies(res) {
  const options = baseCookieOptions();
  res.clearCookie(ACCESS_COOKIE, options);
  res.clearCookie(REFRESH_COOKIE, options);
  res.clearCookie(LEGACY_AUTH_COOKIE, options);
}
