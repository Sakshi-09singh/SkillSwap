export function profileCompletion(user) {
  const checks = [
    Boolean(user.name?.trim()),
    Boolean(user.bio?.trim()),
    Boolean(user.location?.trim()),
    Boolean(user.avatarUrl),
    (user.skillsToTeach?.length || 0) > 0,
    (user.skillsToLearn?.length || 0) > 0,
    (user.availability?.length || 0) > 0,
  ];

  return Math.round((checks.filter(Boolean).length / checks.length) * 100);
}

export function serializeUser(user, includeEmail = false) {
  if (!user) return null;

  const result = {
    id: user.id,
    name: user.name,
    bio: user.bio || "",
    location: user.location || "",
    education: user.education || "",
    profession: user.profession || "",
    avatarUrl: user.avatarUrl || "",
    skillsToTeach: user.skillsToTeach || [],
    skillsToLearn: user.skillsToLearn || [],
    availability: user.availability || [],
    learningPreferences: user.learningPreferences || {},
    profileCompletion: profileCompletion(user),
  };

  if (includeEmail) {
    result.email = user.email;
    result.role = user.role || "user";
    result.notificationPreferences = user.notificationPreferences || {
      exchangeUpdates: true,
      messages: true,
      sessions: true,
      reviews: true,
    };
  }
  return result;
}
