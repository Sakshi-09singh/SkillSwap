export const SKILL_CATEGORIES = [
  "Programming",
  "Design",
  "Marketing",
  "Languages",
  "Business",
  "Music",
  "Writing",
  "Other",
];

export const SKILL_CATALOG = [
  ["JavaScript", "Programming"], ["React", "Programming"], ["Node.js", "Programming"],
  ["Python", "Programming"], ["Java", "Programming"], ["SQL", "Programming"],
  ["HTML & CSS", "Programming"], ["UI/UX Design", "Design"], ["Figma", "Design"],
  ["Graphic Design", "Design"], ["Digital Marketing", "Marketing"], ["SEO", "Marketing"],
  ["Social Media", "Marketing"], ["English", "Languages"], ["Spanish", "Languages"],
  ["French", "Languages"], ["Public Speaking", "Business"], ["Entrepreneurship", "Business"],
  ["Project Management", "Business"], ["Guitar", "Music"], ["Piano", "Music"],
  ["Creative Writing", "Writing"], ["Copywriting", "Writing"], ["Photography", "Design"],
].map(([name, category]) => ({ name, category }));
