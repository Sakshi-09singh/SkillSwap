function skillNames(skills = []) {
  return new Set(skills.map((skill) => skill.name.trim().toLocaleLowerCase()));
}

export function getPendingExchangePairKey(requesterId, recipientId, offeringSkill, wantedSkill) {
  const users = [String(requesterId), String(recipientId)].sort();
  const skills = [offeringSkill.trim().toLocaleLowerCase(), wantedSkill.trim().toLocaleLowerCase()].sort();
  return JSON.stringify({ users, skills });
}

export function getReciprocalMatch(user, candidate) {
  const canLearn = (user.skillsToLearn || []).filter(
    (skill) => skillNames(candidate.skillsToTeach).has(skill.name.toLocaleLowerCase())
  );
  const canTeach = (user.skillsToTeach || []).filter(
    (skill) => skillNames(candidate.skillsToLearn).has(skill.name.toLocaleLowerCase())
  );

  if (canLearn.length === 0 || canTeach.length === 0) return null;

  const totalGoals = (user.skillsToLearn?.length || 0) + (user.skillsToTeach?.length || 0);
  const compatibility = Math.round(((canLearn.length + canTeach.length) / totalGoals) * 100);

  return {
    user: candidate,
    compatibility,
    canLearn: canLearn.map((skill) => skill.name),
    canTeach: canTeach.map((skill) => skill.name),
  };
}
