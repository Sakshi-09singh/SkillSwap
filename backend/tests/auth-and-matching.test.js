import assert from "node:assert/strict";
import test from "node:test";
import jwt from "jsonwebtoken";
import { createRefreshToken, createSessionToken, hashRefreshToken } from "../utils/auth.js";
import { getPendingExchangePairKey, getReciprocalMatch } from "../services/matchingService.js";
import verifyRequestOrigin from "../middleware/verifyRequestOrigin.js";
import { sessionsOverlap } from "../services/schedulingService.js";

test("refresh tokens are random and only their hash is needed for lookup", () => {
  const first = createRefreshToken();
  const second = createRefreshToken();

  assert.notEqual(first, second);
  assert.equal(first.length, 64);
  assert.match(hashRefreshToken(first), /^[a-f0-9]{64}$/);
  assert.equal(hashRefreshToken(first), hashRefreshToken(first));
});

test("access JWTs expire after fifteen minutes and carry the session version", () => {
  const previousSecret = process.env.JWT_ACCESS_SECRET;
  process.env.JWT_ACCESS_SECRET = "test-only-signing-secret-with-enough-entropy";

  try {
    const token = createSessionToken({ id: "user-123", sessionVersion: 4 });
    const payload = jwt.verify(token, process.env.JWT_ACCESS_SECRET);
    assert.equal(payload.sub, "user-123");
    assert.equal(payload.version, 4);
    assert.equal(payload.exp - payload.iat, 15 * 60);
  } finally {
    if (previousSecret === undefined) delete process.env.JWT_ACCESS_SECRET;
    else process.env.JWT_ACCESS_SECRET = previousSecret;
  }
});

test("reciprocal matching requires both complementary skill directions", () => {
  const currentUser = {
    skillsToTeach: [{ name: "JavaScript" }],
    skillsToLearn: [{ name: "UI/UX Design" }],
  };
  const reciprocal = {
    id: "partner-1",
    skillsToTeach: [{ name: "ui/ux design" }],
    skillsToLearn: [{ name: "javascript" }],
  };
  const oneWay = {
    id: "partner-2",
    skillsToTeach: [{ name: "UI/UX Design" }],
    skillsToLearn: [],
  };

  const match = getReciprocalMatch(currentUser, reciprocal);
  assert.deepEqual(match.canLearn, ["UI/UX Design"]);
  assert.deepEqual(match.canTeach, ["JavaScript"]);
  assert.equal(match.compatibility, 100);
  assert.equal(getReciprocalMatch(currentUser, oneWay), null);
});

test("pending exchange keys prevent equivalent requests in either direction", () => {
  const first = getPendingExchangePairKey("user-a", "user-b", "React", "Design");
  const reversed = getPendingExchangePairKey("user-b", "user-a", "design", "react");
  const differentSkills = getPendingExchangePairKey("user-a", "user-b", "React", "Python");

  assert.equal(first, reversed);
  assert.notEqual(first, differentSkills);
});

test("session overlap checks allow adjacent sessions and reject intersecting times", () => {
  const start = "2026-12-13T10:00:00.000Z";
  assert.equal(sessionsOverlap(start, 60, "2026-12-13T11:00:00.000Z", 30), false);
  assert.equal(sessionsOverlap(start, 60, "2026-12-13T10:45:00.000Z", 30), true);
  assert.equal(sessionsOverlap(start, 30, "2026-12-13T10:15:00.000Z", 15), true);
});

test("mutating browser requests only accept the configured frontend origin", () => {
  const previousClientUrl = process.env.CLIENT_URL;
  process.env.CLIENT_URL = "http://localhost:5173";

  function run(origin) {
    const response = {
      statusCode: 200,
      body: null,
      status(code) {
        this.statusCode = code;
        return this;
      },
      json(body) {
        this.body = body;
        return this;
      },
    };
    let continued = false;
    verifyRequestOrigin(
      { method: "POST", get: () => origin },
      response,
      () => { continued = true; }
    );
    return { response, continued };
  }

  try {
    assert.equal(run("http://localhost:5173").continued, true);
    assert.equal(run("https://untrusted.example").response.statusCode, 403);
    assert.equal(run(undefined).continued, true);
  } finally {
    if (previousClientUrl === undefined) delete process.env.CLIENT_URL;
    else process.env.CLIENT_URL = previousClientUrl;
  }
});
