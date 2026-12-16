import User from "../models/User.js";
import { SKILL_CATALOG, SKILL_CATEGORIES } from "../data/skills.js";
import { serializeUser } from "../utils/profile.js";

const levels = new Set(["Beginner", "Intermediate", "Advanced"]);
const skillField = (kind) => (kind === "teaching" ? "skillsToTeach" : "skillsToLearn");

export async function getSkillCatalog(req, res) {
  const search = typeof req.query.search === "string" ? req.query.search.trim().toLowerCase() : "";
  const category = typeof req.query.category === "string" ? req.query.category : "";
  const skills = SKILL_CATALOG.filter((skill) => (
    (!category || category === "All" || skill.category === category) &&
    (!search || skill.name.toLowerCase().includes(search))
  ));

  return res.json({ success: true, categories: SKILL_CATEGORIES, skills });
}

export async function addUserSkill(req, res) {
  const kind = req.params.kind;
  const { name, category, level } = req.body || {};
  const field = skillField(kind);

  if (!["teaching", "learning"].includes(kind)) {
    return res.status(400).json({ success: false, message: "Skill type must be teaching or learning." });
  }
  if (
    typeof name !== "string" ||
    name.trim().length < 2 ||
    name.trim().length > 80 ||
    !SKILL_CATEGORIES.includes(category) ||
    !levels.has(level)
  ) {
    return res.status(400).json({ success: false, message: "Provide a valid skill name, category, and proficiency level." });
  }

  const normalizedName = name.trim().toLocaleLowerCase();
  if (req.user[field].some((skill) => skill.name.toLocaleLowerCase() === normalizedName)) {
    return res.status(409).json({ success: false, message: "That skill is already on your list." });
  }

  req.user[field].push({ name: name.trim(), category, level });
  await req.user.save();
  return res.status(201).json({ success: true, user: serializeUser(req.user, true) });
}

export async function removeUserSkill(req, res) {
  const kind = req.params.kind;
  if (!["teaching", "learning"].includes(kind)) {
    return res.status(400).json({ success: false, message: "Skill type must be teaching or learning." });
  }

  const field = skillField(kind);
  const skillName = req.params.name.toLocaleLowerCase();
  req.user[field] = req.user[field].filter((skill) => skill.name.toLocaleLowerCase() !== skillName);
  await req.user.save();
  return res.json({ success: true, user: serializeUser(req.user, true) });
}

export async function getUserSkills(req, res) {
  const user = await User.findById(req.user.id).select("skillsToTeach skillsToLearn");
  return res.json({
    success: true,
    skillsToTeach: user.skillsToTeach,
    skillsToLearn: user.skillsToLearn,
  });
}
