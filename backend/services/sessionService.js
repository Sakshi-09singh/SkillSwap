import { randomUUID } from "node:crypto";
import RefreshToken from "../models/RefreshToken.js";
import {
  ACCESS_COOKIE,
  REFRESH_COOKIE,
  SESSION_MAX_AGE,
  accessCookieOptions,
  clearSessionCookies,
  createRefreshToken,
  createSessionToken,
  hashRefreshToken,
  refreshCookieOptions,
} from "../utils/auth.js";

export async function issueSessionCookies(res, user, familyId = randomUUID()) {
  const refreshToken = createRefreshToken();
  await RefreshToken.create({
    user: user._id,
    tokenHash: hashRefreshToken(refreshToken),
    familyId,
    sessionVersion: user.sessionVersion ?? 0,
    expiresAt: new Date(Date.now() + SESSION_MAX_AGE),
  });

  clearSessionCookies(res);
  res.cookie(ACCESS_COOKIE, createSessionToken(user), accessCookieOptions());
  res.cookie(REFRESH_COOKIE, refreshToken, refreshCookieOptions());
}

export async function revokeRefreshFamily(familyId) {
  await RefreshToken.updateMany(
    { familyId, revokedAt: null },
    { $set: { revokedAt: new Date() } }
  );
}

export async function revokeUserRefreshTokens(userId) {
  await RefreshToken.updateMany(
    { user: userId, revokedAt: null },
    { $set: { revokedAt: new Date() } }
  );
}

export { clearSessionCookies, hashRefreshToken };
