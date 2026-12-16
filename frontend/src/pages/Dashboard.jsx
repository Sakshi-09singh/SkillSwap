import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, CalendarDays, CheckCircle2, Clock3, Sparkles, Users } from "lucide-react";
import PageHeader from "../components/common/PageHeader";
import SkillPill from "../components/common/SkillPill";
import UserAvatar from "../components/common/UserAvatar";
import api from "../services/api";

function Dashboard() {
  const [dashboard, setDashboard] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    api.get("/dashboard")
      .then(({ data }) => setDashboard(data.dashboard))
      .catch((requestError) => setError(requestError.response?.data?.message || "Could not load your dashboard."));
  }, []);

  if (error) return <p role="alert" className="rounded-xl border border-red-200 bg-red-50 p-4 text-red-700">{error}</p>;
  if (!dashboard) return <p className="py-16 text-center text-slate-500">Loading your dashboard...</p>;

  const { user, stats, matches, upcomingSessions, recentActivity } = dashboard;

  return (
    <>
      <PageHeader
        eyebrow="Your learning space"
        title={`Welcome back, ${user.name.split(" ")[0]}`}
        description="Build a learning routine, meet people with complementary skills, and keep your exchanges moving."
        action={(
          <Link to="/dashboard/profile" className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700">
            Complete profile <ArrowRight size={16} />
          </Link>
        )}
      />

      <section className="mb-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-[1.4fr_1fr_1fr_1fr]">
        <div className="rounded-2xl bg-indigo-700 p-5 text-white shadow-sm">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-sm text-indigo-100">Profile completion</p>
              <p className="mt-2 text-3xl font-semibold">{user.profileCompletion}%</p>
            </div>
            <CheckCircle2 className="text-indigo-200" />
          </div>
          <div className="mt-5 h-2 overflow-hidden rounded-full bg-indigo-900/40">
            <div className="h-full rounded-full bg-white transition-all" style={{ width: `${user.profileCompletion}%` }} />
          </div>
          <Link to="/dashboard/profile" className="mt-3 inline-block text-sm text-indigo-100 hover:text-white">Add your details →</Link>
        </div>
        <StatCard label="Skills to teach" value={stats.teachingSkills} icon={<Sparkles size={19} />} />
        <StatCard label="Skills to learn" value={stats.learningSkills} icon={<Clock3 size={19} />} />
        <StatCard label="Incoming requests" value={stats.incomingRequests} icon={<Users size={19} />} />
      </section>

      <div className="grid gap-6 xl:grid-cols-[1.4fr_1fr]">
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="text-lg font-semibold">Suggested skill matches</h2>
              <p className="mt-1 text-sm text-slate-500">People whose learning goals match what you can teach.</p>
            </div>
            <Link to="/dashboard/discover" className="text-sm font-semibold text-indigo-700">Explore all</Link>
          </div>
          {matches.length === 0 ? (
            <EmptyState text="Add skills you teach and want to learn to find reciprocal matches." link="/dashboard/skills" action="Add skills" />
          ) : (
            <div className="grid gap-3 md:grid-cols-2">
              {matches.map((match) => (
                <article key={match.user.id} className="rounded-xl border border-slate-100 p-4">
                  <div className="flex items-center gap-3">
                    <UserAvatar user={match.user} />
                    <div className="min-w-0">
                      <Link to={`/dashboard/people/${match.user.id}`} className="font-semibold hover:text-indigo-700">{match.user.name}</Link>
                      <p className="text-xs text-slate-500">{match.compatibility}% compatible</p>
                    </div>
                  </div>
                  <p className="mt-4 text-xs font-semibold uppercase tracking-wide text-slate-400">You can learn</p>
                  <div className="mt-2 flex flex-wrap gap-1.5">{match.canLearn.map((skill) => <SkillPill key={skill}>{skill}</SkillPill>)}</div>
                  <p className="mt-3 text-xs font-semibold uppercase tracking-wide text-slate-400">You can teach</p>
                  <div className="mt-2 flex flex-wrap gap-1.5">{match.canTeach.map((skill) => <SkillPill key={skill} tone="green">{skill}</SkillPill>)}</div>
                </article>
              ))}
            </div>
          )}
        </section>

        <div className="space-y-6">
          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-lg font-semibold">Upcoming sessions</h2>
              <Link to="/dashboard/sessions" className="text-sm font-semibold text-indigo-700">View all</Link>
            </div>
            {upcomingSessions.length === 0 ? (
              <EmptyState text="Accepted an exchange? Schedule your first learning session." link="/dashboard/requests" action="View requests" />
            ) : (
              <div className="space-y-3">
                {upcomingSessions.map((session) => (
                  <div key={session._id} className="flex gap-3 rounded-xl bg-slate-50 p-3">
                    <div className="grid h-10 w-10 shrink-0 place-items-center rounded-lg bg-indigo-100 text-indigo-700"><CalendarDays size={18} /></div>
                    <div className="min-w-0">
                      <p className="truncate font-medium">{session.title}</p>
                      <p className="text-sm text-slate-500">{new Date(session.startsAt).toLocaleString()}</p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-lg font-semibold">Recent activity</h2>
              <Link to="/dashboard/notifications" className="text-sm font-semibold text-indigo-700">All activity</Link>
            </div>
            {recentActivity.length === 0 ? (
              <p className="py-4 text-sm text-slate-500">Your requests, messages, and session updates will show here.</p>
            ) : (
              <ul className="divide-y divide-slate-100">
                {recentActivity.map((item) => (
                  <li key={item._id} className="py-3">
                    <p className="text-sm text-slate-700">{item.message}</p>
                    <p className="mt-1 text-xs text-slate-400">{new Date(item.createdAt).toLocaleString()}</p>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      </div>
    </>
  );
}

function StatCard({ label, value, icon }) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex items-center justify-between text-slate-500">
        <span className="text-sm">{label}</span>
        <span className="text-indigo-600">{icon}</span>
      </div>
      <p className="mt-3 text-3xl font-semibold text-slate-900">{value}</p>
    </div>
  );
}

function EmptyState({ text, link, action }) {
  return (
    <div className="rounded-xl bg-slate-50 px-4 py-6 text-center">
      <p className="text-sm text-slate-500">{text}</p>
      <Link to={link} className="mt-3 inline-block text-sm font-semibold text-indigo-700">{action} →</Link>
    </div>
  );
}

export default Dashboard;
