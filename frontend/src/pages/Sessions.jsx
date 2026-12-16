import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import PageHeader from "../components/common/PageHeader";
import api from "../services/api";

function Sessions() {
  const [sessions, setSessions] = useState([]);
  const [exchanges, setExchanges] = useState([]);
  const [selectedExchange, setSelectedExchange] = useState("");
  const [title, setTitle] = useState("");
  const [startsAt, setStartsAt] = useState("");
  const [durationMinutes, setDurationMinutes] = useState(60);
  const [reviewDraft, setReviewDraft] = useState({});
  const [reviewedSessionIds, setReviewedSessionIds] = useState(new Set());
  const [rescheduleDraft, setRescheduleDraft] = useState({});
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState("");
  const [now, setNow] = useState(0);

  async function load() {
    const [sessionResponse, exchangeResponse, reviewResponse] = await Promise.all([
      api.get("/sessions"),
      api.get("/exchanges"),
      api.get("/reviews/written"),
    ]);
    setSessions(sessionResponse.data.sessions);
    setExchanges(exchangeResponse.data.exchanges.filter((exchange) => exchange.status === "accepted"));
    setReviewedSessionIds(new Set(reviewResponse.data.sessionIds));
  }

  useEffect(() => {
    let active = true;
    Promise.all([
      api.get("/sessions"),
      api.get("/exchanges"),
      api.get("/reviews/written"),
    ])
      .then(([sessionResponse, exchangeResponse, reviewResponse]) => {
        if (!active) return;
        setSessions(sessionResponse.data.sessions);
        setExchanges(exchangeResponse.data.exchanges.filter((exchange) => exchange.status === "accepted"));
        setReviewedSessionIds(new Set(reviewResponse.data.sessionIds));
      })
      .catch((requestError) => {
        if (active) setError(requestError.response?.data?.message || "Could not load sessions.");
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 30_000);
    return () => window.clearInterval(timer);
  }, []);

  async function schedule(event) {
    event.preventDefault();
    setError("");
    setMessage("");
    try {
      await api.post("/sessions", {
        exchangeId: selectedExchange,
        title,
        startsAt: new Date(startsAt).toISOString(),
        durationMinutes: Number(durationMinutes),
      });
      setTitle("");
      setStartsAt("");
      setMessage("Session scheduled.");
      await load();
    } catch (requestError) {
      setError(requestError.response?.data?.message || "Could not schedule this session.");
    }
  }

  async function updateStatus(session, action) {
    setBusy(session._id);
    setError("");
    try {
      await api.patch(`/sessions/${session._id}/status`, { action });
      await load();
    } catch (requestError) {
      setError(requestError.response?.data?.message || "Could not update this session.");
    } finally {
      setBusy("");
    }
  }

  async function reschedule(session) {
    setBusy(session._id);
    setError("");
    try {
      await api.patch(`/sessions/${session._id}`, {
        startsAt: new Date(rescheduleDraft[session._id]).toISOString(),
      });
      setRescheduleDraft((current) => ({ ...current, [session._id]: "" }));
      setMessage("Session time updated.");
      await load();
    } catch (requestError) {
      setError(requestError.response?.data?.message || "Could not reschedule this session.");
    } finally {
      setBusy("");
    }
  }

  async function submitReview(session) {
    const draft = reviewDraft[session._id] || {};
    setBusy(session._id);
    setError("");
    try {
      await api.post("/reviews", {
        sessionId: session._id,
        rating: Number(draft.rating || 5),
        comment: draft.comment || "",
      });
      await load();
      setMessage("Thanks for sharing your review.");
    } catch (requestError) {
      setError(requestError.response?.data?.message || "Could not submit your review.");
    } finally {
      setBusy("");
    }
  }

  const pendingSessions = sessions.filter((session) => session.status === "scheduled");
  const pastSessions = sessions.filter((session) => session.status !== "scheduled");

  return (
    <>
      <PageHeader eyebrow="Keep learning together" title="Learning sessions" description="Schedule a session from an accepted exchange, then reschedule, cancel, complete, and review it here." />
      {error && <Notice tone="error">{error}</Notice>}
      {message && <Notice tone="success">{message}</Notice>}

      <section className="mb-6 rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
        <h2 className="text-lg font-semibold">Schedule a session</h2>
        {exchanges.length === 0 ? (
          <p className="mt-2 text-sm text-slate-500">You need an accepted exchange before you can schedule. <Link to="/dashboard/requests" className="font-semibold text-indigo-700">View requests</Link></p>
        ) : (
          <form onSubmit={schedule} className="mt-4 grid gap-3 md:grid-cols-2 xl:grid-cols-5">
            <select value={selectedExchange} onChange={(event) => setSelectedExchange(event.target.value)} required className="min-w-0 rounded-lg border border-slate-200 px-3 py-2.5">
              <option value="">Select an exchange</option>
              {exchanges.map((exchange) => <option key={exchange._id} value={exchange._id}>{exchange.requester.name} ↔ {exchange.recipient.name}: {exchange.offeringSkill} / {exchange.wantedSkill}</option>)}
            </select>
            <input value={title} onChange={(event) => setTitle(event.target.value)} required minLength={2} maxLength={120} placeholder="Session topic" className="min-w-0 rounded-lg border border-slate-200 px-3 py-2.5" />
            <input type="datetime-local" value={startsAt} onChange={(event) => setStartsAt(event.target.value)} required className="min-w-0 rounded-lg border border-slate-200 px-3 py-2.5" />
            <select value={durationMinutes} onChange={(event) => setDurationMinutes(event.target.value)} className="min-w-0 rounded-lg border border-slate-200 px-3 py-2.5">
              {[30, 45, 60, 90].map((minutes) => <option key={minutes} value={minutes}>{minutes} minutes</option>)}
            </select>
            <button type="submit" className="rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700">Schedule</button>
          </form>
        )}
      </section>

      <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
        <h2 className="text-lg font-semibold">Upcoming and active</h2>
        {pendingSessions.length === 0 ? <p className="mt-4 rounded-xl bg-slate-50 p-6 text-center text-sm text-slate-500">No scheduled sessions.</p> : (
          <div className="mt-4 grid gap-4 lg:grid-cols-2">
            {pendingSessions.map((session) => (
              <article key={session._id} className="rounded-xl border border-slate-100 p-4">
                <div className="flex items-start justify-between gap-3">
                  <div><h3 className="font-semibold">{session.title}</h3><p className="mt-1 text-sm text-slate-500">{new Date(session.startsAt).toLocaleString()} · {session.durationMinutes} min</p></div>
                  <span className="rounded-full bg-indigo-50 px-2.5 py-1 text-xs font-semibold text-indigo-700">Scheduled</span>
                </div>
                <p className="mt-3 text-xs text-slate-500">With {session.participants.map((person) => person.name).join(" and ")}</p>
                <div className="mt-4 flex flex-wrap gap-2">
                  <input aria-label="New session time" type="datetime-local" value={rescheduleDraft[session._id] || ""} onChange={(event) => setRescheduleDraft((current) => ({ ...current, [session._id]: event.target.value }))} className="min-w-0 flex-1 rounded-lg border border-slate-200 px-2 py-2 text-sm" />
                  <button type="button" disabled={!rescheduleDraft[session._id] || busy === session._id} onClick={() => reschedule(session)} className="rounded-lg border border-slate-200 px-3 py-2 text-sm font-semibold disabled:opacity-40">Reschedule</button>
                  <button type="button" disabled={busy === session._id} onClick={() => updateStatus(session, "cancel")} className="rounded-lg border border-rose-200 px-3 py-2 text-sm font-semibold text-rose-600 hover:bg-rose-50">Cancel</button>
                  <button type="button" disabled={busy === session._id || now < new Date(session.startsAt).getTime() + session.durationMinutes * 60_000} onClick={() => updateStatus(session, "complete")} className="rounded-lg bg-emerald-600 px-3 py-2 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-40">Complete</button>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      <section className="mt-6 rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
        <h2 className="text-lg font-semibold">Past sessions</h2>
        {pastSessions.length === 0 ? <p className="mt-3 text-sm text-slate-500">Completed and cancelled sessions will appear here.</p> : (
          <div className="mt-4 space-y-3">
            {pastSessions.map((session) => (
              <article key={session._id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-slate-50 p-4">
                <div><h3 className="font-medium">{session.title}</h3><p className="text-sm text-slate-500">{new Date(session.startsAt).toLocaleDateString()} · {session.status}</p></div>
                {session.status === "completed" && !reviewedSessionIds.has(session._id) && (
                  <div className="flex flex-wrap items-center gap-2">
                    <select aria-label="Review rating" value={reviewDraft[session._id]?.rating || "5"} onChange={(event) => setReviewDraft((current) => ({ ...current, [session._id]: { ...current[session._id], rating: event.target.value } }))} className="rounded-lg border border-slate-200 px-2 py-2">
                      {[5, 4, 3, 2, 1].map((rating) => <option key={rating} value={rating}>{rating} stars</option>)}
                    </select>
                    <input aria-label="Review comment" value={reviewDraft[session._id]?.comment || ""} maxLength={1000} onChange={(event) => setReviewDraft((current) => ({ ...current, [session._id]: { ...current[session._id], comment: event.target.value } }))} placeholder="Leave a review" className="rounded-lg border border-slate-200 px-3 py-2" />
                    <button type="button" disabled={busy === session._id} onClick={() => submitReview(session)} className="rounded-lg bg-indigo-600 px-3 py-2 text-sm font-semibold text-white">Review</button>
                  </div>
                )}
                {session.status === "completed" && reviewedSessionIds.has(session._id) && <span className="text-sm font-medium text-emerald-700">Review submitted</span>}
              </article>
            ))}
          </div>
        )}
      </section>
    </>
  );
}

function Notice({ tone, children }) {
  return <p role={tone === "error" ? "alert" : "status"} className={`mb-5 rounded-xl border px-4 py-3 text-sm ${tone === "error" ? "border-red-200 bg-red-50 text-red-700" : "border-emerald-200 bg-emerald-50 text-emerald-800"}`}>{children}</p>;
}

export default Sessions;
