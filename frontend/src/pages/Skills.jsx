import { useEffect, useMemo, useState } from "react";
import PageHeader from "../components/common/PageHeader";
import SkillPill from "../components/common/SkillPill";
import api from "../services/api";

function Skills() {
  const [catalog, setCatalog] = useState([]);
  const [categories, setCategories] = useState([]);
  const [profile, setProfile] = useState({ skillsToTeach: [], skillsToLearn: [] });
  const [category, setCategory] = useState("All");
  const [search, setSearch] = useState("");
  const [level, setLevel] = useState("Beginner");
  const [customName, setCustomName] = useState("");
  const [customCategory, setCustomCategory] = useState("Other");
  const [customKind, setCustomKind] = useState("teaching");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState("");

  useEffect(() => {
    let active = true;
    Promise.all([
      api.get("/skills", { params: { category, search } }),
      api.get("/profile"),
    ])
      .then(([catalogResponse, profileResponse]) => {
        if (!active) return;
        setCatalog(catalogResponse.data.skills);
        setCategories(catalogResponse.data.categories);
        setProfile(profileResponse.data.user);
      })
      .catch((requestError) => {
        if (active) setError(requestError.response?.data?.message || "Could not load skills.");
      });
    return () => {
      active = false;
    };
  }, [category, search]);

  const selectedSkills = useMemo(() => new Set([
    ...profile.skillsToTeach.map((skill) => `teaching:${skill.name.toLowerCase()}`),
    ...profile.skillsToLearn.map((skill) => `learning:${skill.name.toLowerCase()}`),
  ]), [profile]);

  async function addSkill(skill, kind) {
    const key = `${kind}:${skill.name.toLowerCase()}`;
    if (selectedSkills.has(key)) return;
    setSaving(key);
    setError("");
    try {
      const { data } = await api.post(`/skills/${kind}`, { ...skill, level });
      setProfile(data.user);
    } catch (requestError) {
      setError(requestError.response?.data?.message || "Could not add that skill.");
    } finally {
      setSaving("");
    }
  }

  async function removeSkill(skill, kind) {
    const key = `${kind}:${skill.name.toLowerCase()}`;
    setSaving(key);
    setError("");
    try {
      const { data } = await api.delete(`/skills/${kind}/${encodeURIComponent(skill.name)}`);
      setProfile(data.user);
    } catch (requestError) {
      setError(requestError.response?.data?.message || "Could not remove that skill.");
    } finally {
      setSaving("");
    }
  }

  return (
    <>
      <PageHeader eyebrow="Your learning goals" title="Manage skills" description="Choose what you can teach and what you want to learn. Reciprocal matches are built from both lists." />
      {error && <p role="alert" className="mb-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}

      <div className="grid gap-5 lg:grid-cols-2">
        <SkillList title="Skills I can teach" skills={profile.skillsToTeach} kind="teaching" onRemove={removeSkill} saving={saving} tone="green" />
        <SkillList title="Skills I want to learn" skills={profile.skillsToLearn} kind="learning" onRemove={removeSkill} saving={saving} tone="indigo" />
      </div>

      <section className="mt-6 rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="text-xl font-semibold">Explore skill catalog</h2>
            <p className="mt-1 text-sm text-slate-500">Pick a proficiency level, then add a skill to either list.</p>
          </div>
          <label className="text-sm">
            <span className="mr-2 font-medium">Your level</span>
            <select value={level} onChange={(event) => setLevel(event.target.value)} className="rounded-lg border border-slate-200 px-3 py-2">
              {["Beginner", "Intermediate", "Advanced"].map((item) => <option key={item}>{item}</option>)}
            </select>
          </label>
        </div>
        <div className="mt-5 grid gap-3 sm:grid-cols-[1fr_220px]">
          <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search skills..." className="rounded-lg border border-slate-200 px-3 py-2.5 outline-none focus:border-indigo-500" />
          <select value={category} onChange={(event) => setCategory(event.target.value)} className="rounded-lg border border-slate-200 px-3 py-2.5">
            {["All", ...categories].map((item) => <option key={item}>{item}</option>)}
          </select>
        </div>
        <div className="mt-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {catalog.map((skill) => (
            <article key={skill.name} className="rounded-xl border border-slate-100 p-4">
              <div className="flex items-start justify-between gap-3">
                <div><h3 className="font-semibold">{skill.name}</h3><p className="mt-1 text-xs text-slate-500">{skill.category}</p></div>
                <SkillPill tone="slate">{level}</SkillPill>
              </div>
              <div className="mt-4 flex gap-2">
                <AddButton label="Teach" disabled={saving === `teaching:${skill.name.toLowerCase()}`} onClick={() => addSkill(skill, "teaching")} />
                <AddButton label="Learn" disabled={saving === `learning:${skill.name.toLowerCase()}`} onClick={() => addSkill(skill, "learning")} />
              </div>
            </article>
          ))}
          {catalog.length === 0 && <p className="text-sm text-slate-500">No catalog skills match your search.</p>}
        </div>
        <form
          onSubmit={(event) => {
            event.preventDefault();
            if (!customName.trim()) return;
            addSkill({ name: customName.trim(), category: customCategory }, customKind);
            setCustomName("");
          }}
          className="mt-6 flex flex-wrap gap-3 border-t border-slate-100 pt-5"
        >
          <input value={customName} onChange={(event) => setCustomName(event.target.value)} maxLength={80} minLength={2} placeholder="Add a skill not listed" className="min-w-[220px] flex-1 rounded-lg border border-slate-200 px-3 py-2.5" />
          <select value={customCategory} onChange={(event) => setCustomCategory(event.target.value)} className="rounded-lg border border-slate-200 px-3 py-2.5">
            {categories.map((item) => <option key={item}>{item}</option>)}
          </select>
          <select value={customKind} onChange={(event) => setCustomKind(event.target.value)} className="rounded-lg border border-slate-200 px-3 py-2.5">
            <option value="teaching">I can teach this</option>
            <option value="learning">I want to learn this</option>
          </select>
          <button type="submit" className="rounded-lg bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white">Add custom skill</button>
          <span className="basis-full text-xs text-slate-500">Custom skills are available in your selected list after they’re added.</span>
        </form>
      </section>
    </>
  );
}

function SkillList({ title, skills, kind, onRemove, saving, tone }) {
  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5">
      <h2 className="text-lg font-semibold">{title} <span className="text-sm font-normal text-slate-400">({skills.length})</span></h2>
      {skills.length === 0 ? <p className="mt-4 text-sm text-slate-500">Nothing added yet.</p> : (
        <ul className="mt-4 space-y-2">
          {skills.map((skill) => (
            <li key={skill.name} className="flex items-center justify-between gap-3 rounded-xl bg-slate-50 px-3 py-2.5">
              <div className="flex flex-wrap items-center gap-2"><SkillPill tone={tone}>{skill.name}</SkillPill><span className="text-xs text-slate-500">{skill.category} · {skill.level}</span></div>
              <button type="button" disabled={Boolean(saving)} onClick={() => onRemove(skill, kind)} className="text-sm font-medium text-rose-600 disabled:opacity-50">Remove</button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

function AddButton({ label, disabled, onClick }) {
  return <button type="button" disabled={disabled} onClick={onClick} className="flex-1 rounded-lg bg-slate-100 px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-indigo-50 hover:text-indigo-700 disabled:opacity-40">{disabled ? "Added" : `+ ${label}`}</button>;
}

export default Skills;
