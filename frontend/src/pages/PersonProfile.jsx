import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { Flag, MessageCircle } from "lucide-react";
import PageHeader from "../components/common/PageHeader";
import SkillPill from "../components/common/SkillPill";
import UserAvatar from "../components/common/UserAvatar";
import api from "../services/api";

function PersonProfile() {
  const { userId } = useParams();
  const [person, setPerson] = useState(null);
  const [error, setError] = useState("");
  const [reportOpen, setReportOpen] = useState(false);
  const [reportReason, setReportReason] = useState("other");
  const [reportDetails, setReportDetails] = useState("");
  const [reportMessage, setReportMessage] = useState("");

  useEffect(() => {
    api.get(`/users/${userId}`)
      .then(({ data }) => setPerson(data.user))
      .catch((requestError) => setError(requestError.response?.data?.message || "Could not load this profile."));
  }, [userId]);

  async function submitReport(event) {
    event.preventDefault();
    setError("");
    setReportMessage("");
    try {
      const { data } = await api.post("/reports", {
        userId,
        reason: reportReason,
        details: reportDetails,
      });
      setReportMessage(data.message);
      setReportOpen(false);
      setReportDetails("");
    } catch (requestError) {
      setError(requestError.response?.data?.message || "Could not submit this report.");
    }
  }

  if (error) return <p role="alert" className="rounded-xl border border-red-200 bg-red-50 p-4 text-red-700">{error}</p>;
  if (!person) return <p className="py-16 text-center text-slate-500">Loading profile...</p>;

  return (
    <>
      <PageHeader eyebrow="Community member" title="Skill partner profile" />
      <section className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8">
        <div className="flex flex-wrap items-start gap-5">
          <UserAvatar user={person} size="lg" />
          <div className="min-w-0 flex-1">
            <h2 className="text-2xl font-semibold">{person.name}</h2>
            <p className="mt-1 text-slate-500">{[person.profession, person.location].filter(Boolean).join(" · ") || "SkillSwap member"}</p>
            {person.education && <p className="mt-1 text-sm text-slate-500">{person.education}</p>}
          </div>
          <div className="flex flex-wrap gap-2">
            <Link to={`/dashboard/chat?userId=${person.id}`} className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700"><MessageCircle size={16} /> Message</Link>
            <button type="button" onClick={() => setReportOpen((current) => !current)} className="inline-flex items-center gap-2 rounded-lg border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-600 hover:bg-slate-50"><Flag size={15} /> Report</button>
          </div>
        </div>
        <p className="mt-6 max-w-3xl leading-7 text-slate-700">{person.bio || "This member has not added a bio yet."}</p>
        <div className="mt-8 grid gap-8 md:grid-cols-2">
          <SkillSection title="Can teach" skills={person.skillsToTeach} tone="green" />
          <SkillSection title="Wants to learn" skills={person.skillsToLearn} tone="indigo" />
        </div>
        <div className="mt-8 border-t border-slate-100 pt-6">
          <h3 className="font-semibold">Availability</h3>
          {person.availability.length ? (
            <ul className="mt-3 flex flex-wrap gap-2">
              {person.availability.map((slot, index) => <li key={`${slot.day}-${index}`} className="rounded-lg bg-slate-50 px-3 py-2 text-sm text-slate-600">{slot.day}, {slot.startTime}–{slot.endTime}</li>)}
            </ul>
          ) : <p className="mt-2 text-sm text-slate-500">No availability posted yet.</p>}
        </div>
      </section>
      {reportMessage && <p role="status" className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">{reportMessage}</p>}
      {reportOpen && (
        <form onSubmit={submitReport} className="mt-4 max-w-xl space-y-3 rounded-2xl border border-slate-200 bg-white p-5">
          <h2 className="font-semibold">Report this profile</h2>
          <select value={reportReason} onChange={(event) => setReportReason(event.target.value)} className="w-full rounded-lg border border-slate-200 px-3 py-2.5">
            <option value="harassment">Harassment</option>
            <option value="spam">Spam</option>
            <option value="inappropriate-content">Inappropriate content</option>
            <option value="impersonation">Impersonation</option>
            <option value="other">Other</option>
          </select>
          <textarea value={reportDetails} onChange={(event) => setReportDetails(event.target.value)} maxLength={1000} rows={3} placeholder="Optional details" className="w-full rounded-lg border border-slate-200 px-3 py-2.5" />
          <div className="flex gap-2">
            <button type="submit" className="rounded-lg bg-rose-600 px-4 py-2 text-sm font-semibold text-white">Submit report</button>
            <button type="button" onClick={() => setReportOpen(false)} className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-semibold">Cancel</button>
          </div>
        </form>
      )}
    </>
  );
}

function SkillSection({ title, skills, tone }) {
  return (
    <div>
      <h3 className="font-semibold">{title}</h3>
      {skills.length ? <div className="mt-3 flex flex-wrap gap-2">{skills.map((skill) => <SkillPill key={skill.name} tone={tone}>{skill.name} · {skill.level}</SkillPill>)}</div> : <p className="mt-2 text-sm text-slate-500">No skills added.</p>}
    </div>
  );
}

export default PersonProfile;
