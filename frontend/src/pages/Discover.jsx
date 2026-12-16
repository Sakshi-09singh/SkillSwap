import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { MessageCircle, Search, Sparkles } from "lucide-react";
import PageHeader from "../components/common/PageHeader";
import SkillPill from "../components/common/SkillPill";
import UserAvatar from "../components/common/UserAvatar";
import api from "../services/api";

function Discover() {
  const [results, setResults] = useState({ key: "", users: [], matches: {}, pagination: null });
  const [requestError, setRequestError] = useState({ key: "", message: "" });
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [category, setCategory] = useState("All");
  const [level, setLevel] = useState("All");
  const [page, setPage] = useState(1);
  const [sending, setSending] = useState("");
  const [sent, setSent] = useState(new Set());
  const pageSize = 12;
  const queryKey = JSON.stringify({ search: debouncedSearch, category, level, page });
  const loading = results.key !== queryKey && requestError.key !== queryKey;
  const users = results.key === queryKey ? results.users : [];
  const matchByUserId = results.key === queryKey ? results.matches : {};
  const pagination = results.key === queryKey ? results.pagination : null;
  const error = requestError.key === queryKey ? requestError.message : "";

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedSearch(search);
      setPage(1);
    }, 250);
    return () => window.clearTimeout(timer);
  }, [search]);

  useEffect(() => {
    let active = true;
    Promise.all([
      api.get("/users", { params: { search: debouncedSearch, category, level, page, pageSize } }),
      api.get("/matches"),
    ])
      .then(([usersResponse, matchesResponse]) => {
        if (!active) return;
        setResults({
          key: queryKey,
          users: usersResponse.data.users,
          matches: Object.fromEntries(matchesResponse.data.matches.map((match) => [match.user.id, match])),
          pagination: usersResponse.data.pagination,
        });
      })
      .catch((requestError) => {
        if (active) {
          setRequestError({
            key: queryKey,
            message: requestError.response?.data?.message || "Could not load community members.",
          });
        }
      })
      .finally(() => {
        if (active) {
          setRequestError((current) => current.key === queryKey ? current : { key: "", message: "" });
        }
      });
    return () => {
      active = false;
    };
  }, [debouncedSearch, category, level, page, pageSize, queryKey]);

  async function sendRequest(match) {
    setRequestError({ key: queryKey, message: "" });
    setSending(match.user.id);
    try {
      await api.post("/exchanges", {
        recipientId: match.user.id,
        offeringSkill: match.canTeach[0],
        wantedSkill: match.canLearn[0],
      });
      setSent((current) => new Set([...current, match.user.id]));
    } catch (requestError) {
      setRequestError({
        key: queryKey,
        message: requestError.response?.data?.message || "Could not send this exchange request.",
      });
    } finally {
      setSending("");
    }
  }

  return (
    <>
      <PageHeader eyebrow="Find your people" title="Discover skill partners" description="Browse reciprocal matches based on what you can teach and what you want to learn." />
      {error && <p role="alert" className="mb-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}
      <section className="mb-5 grid gap-3 rounded-2xl border border-slate-200 bg-white p-4 sm:grid-cols-[1fr_190px_180px]">
        <label className="relative">
          <Search size={17} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search people or skills" className="w-full rounded-lg border border-slate-200 py-2.5 pl-9 pr-3 outline-none focus:border-indigo-500" />
        </label>
        <select value={category} onChange={(event) => { setCategory(event.target.value); setPage(1); }} className="rounded-lg border border-slate-200 px-3 py-2.5">
          {["All", "Programming", "Design", "Marketing", "Languages", "Business", "Music", "Writing", "Other"].map((item) => <option key={item}>{item}</option>)}
        </select>
        <select value={level} onChange={(event) => { setLevel(event.target.value); setPage(1); }} className="rounded-lg border border-slate-200 px-3 py-2.5">
          {["All", "Beginner", "Intermediate", "Advanced"].map((item) => <option key={item}>{item}</option>)}
        </select>
      </section>

      {loading ? (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3" aria-label="Loading community members">
          {Array.from({ length: 6 }, (_, index) => <div key={index} className="h-72 animate-pulse rounded-2xl border border-slate-200 bg-white p-5"><div className="h-12 w-12 rounded-full bg-slate-100" /><div className="mt-5 h-4 w-2/3 rounded bg-slate-100" /><div className="mt-3 h-3 w-1/2 rounded bg-slate-100" /><div className="mt-8 h-20 rounded bg-slate-100" /></div>)}
        </div>
      ) : error ? (
        <p role="alert" className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>
      ) : users.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-14 text-center">
          <Sparkles className="mx-auto text-indigo-500" />
          <h2 className="mt-3 text-lg font-semibold">No people found</h2>
          <p className="mt-2 text-sm text-slate-500">Try another search or add more skills to improve your matches.</p>
          <Link to="/dashboard/skills" className="mt-4 inline-block font-semibold text-indigo-700">Manage skills →</Link>
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {users.map((person) => {
            const match = matchByUserId[person.id];
            return (
            <article key={person.id} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <div className="flex items-start gap-3">
                <UserAvatar user={person} size="lg" />
                <div className="min-w-0 flex-1">
                  <Link to={`/dashboard/people/${person.id}`} className="text-lg font-semibold hover:text-indigo-700">{person.name}</Link>
                  <p className="mt-0.5 text-sm text-slate-500">{person.location || "Location not set"}</p>
                </div>
                {match && <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-bold text-emerald-700">{match.compatibility}%</span>}
              </div>
              <p className="mt-4 line-clamp-2 min-h-10 text-sm text-slate-600">{person.bio || "A SkillSwap member ready to learn together."}</p>
              <SkillGroup label="They can teach" skills={match?.canLearn || person.skillsToTeach.map((skill) => skill.name)} />
              <SkillGroup label="They want to learn" skills={match?.canTeach || person.skillsToLearn.map((skill) => skill.name)} tone="green" />
              <div className="mt-5 flex gap-2">
                <button type="button" disabled={!match || sending === person.id || sent.has(person.id)} onClick={() => sendRequest(match)} className="flex flex-1 items-center justify-center gap-2 rounded-lg bg-indigo-600 px-3 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50">
                  {sent.has(person.id) ? "Request sent" : match ? "Request exchange" : "Not a reciprocal match"}
                </button>
                <Link to={`/dashboard/chat?userId=${person.id}`} aria-label={`Message ${person.name}`} className="grid place-items-center rounded-lg border border-slate-200 px-3 text-slate-600 hover:bg-slate-50"><MessageCircle size={18} /></Link>
              </div>
            </article>
          );})}
        </div>
      )}
      {!loading && pagination?.totalPages > 1 && (
        <nav aria-label="People pages" className="mt-6 flex items-center justify-between rounded-xl border border-slate-200 bg-white px-4 py-3">
          <button type="button" disabled={page <= 1} onClick={() => setPage((current) => current - 1)} className="rounded-lg border border-slate-200 px-3 py-2 text-sm font-semibold disabled:cursor-not-allowed disabled:opacity-40">Previous</button>
          <span className="text-sm text-slate-600">Page {pagination.page} of {pagination.totalPages} <span className="text-slate-400">({pagination.total} people)</span></span>
          <button type="button" disabled={page >= pagination.totalPages} onClick={() => setPage((current) => current + 1)} className="rounded-lg border border-slate-200 px-3 py-2 text-sm font-semibold disabled:cursor-not-allowed disabled:opacity-40">Next</button>
        </nav>
      )}
    </>
  );
}

function SkillGroup({ label, skills, tone }) {
  return (
    <div className="mt-4">
      <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">{label}</p>
      <div className="mt-2 flex flex-wrap gap-1.5">{skills.map((skill) => <SkillPill key={skill} tone={tone}>{skill}</SkillPill>)}</div>
    </div>
  );
}

export default Discover;
