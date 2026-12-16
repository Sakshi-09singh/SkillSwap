import LearningSession from "../models/LearningSession.js";

export function sessionsOverlap(startA, durationA, startB, durationB) {
  const startATime = new Date(startA).getTime();
  const startBTime = new Date(startB).getTime();
  const endATime = startATime + durationA * 60 * 1000;
  const endBTime = startBTime + durationB * 60 * 1000;

  return startATime < endBTime && startBTime < endATime;
}

export async function findSessionConflict(participants, startsAt, durationMinutes, excludeId) {
  const startDate = new Date(startsAt);
  const query = {
    participants: { $in: participants },
    status: "scheduled",
    startsAt: { $lt: new Date(startDate.getTime() + durationMinutes * 60 * 1000) },
  };
  if (excludeId) query._id = { $ne: excludeId };

  const candidates = await LearningSession.find(query)
    .select("startsAt durationMinutes");
  return candidates.find((candidate) => (
    sessionsOverlap(
      startDate,
      durationMinutes,
      candidate.startsAt,
      candidate.durationMinutes
    )
  )) || null;
}
