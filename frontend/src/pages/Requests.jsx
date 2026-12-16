import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Check, Clock3, X } from "lucide-react";
import PageHeader from "../components/common/PageHeader";
import UserAvatar from "../components/common/UserAvatar";
import api from "../services/api";

function Requests() {
  const [exchanges, setExchanges] = useState([]);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState("");

  async function load() {
    const { data } = await api.get("/exchanges");
    setExchanges(data.exchanges);
  }

  useEffect(() => {
    let active = true;
    api.get("/exchanges")
      .then(({ data }) => {
        if (active) setExchanges(data.exchanges);
      })
      .catch((requestError) => {
        if (active) setError(requestError.response?.data?.message || "Could not load exchange requests.");
      });
    return () => {
      active = false;
    };
  }, []);

  async function update(exchange, action) {
    setBusy(exchange._id);
    setError("");
    try {
      await api.patch(`/exchanges/${exchange._id}`, { action });
      await load();
    } catch (requestError) {
      setError(requestError.response?.data?.message || "Could not update this request.");
    } finally {
      setBusy("");
    }
  }

  const incoming = exchanges.filter((exchange) => exchange.direction === "incoming");
  const outgoing = exchanges.filter((exchange) => exchange.direction === "outgoing");

  return (
    <>
      <PageHeader eyebrow="Skill exchanges" title="Exchange requests" description="Review incoming requests or track the ones you have sent. Accepted exchanges can be scheduled as sessions." />
      {error && <p role="alert" className="mb-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}
      <div className="grid gap-6 xl:grid-cols-2">
        <RequestList title="Incoming" exchanges={incoming} direction="incoming" onAction={update} busy={busy} />
        <RequestList title="Sent by you" exchanges={outgoing} direction="outgoing" onAction={update} busy={busy} />
      </div>
      <p className="mt-6 text-sm text-slate-500">Need to coordinate first? <Link to="/dashboard/chat" className="font-semibold text-indigo-700">Open your messages</Link>.</p>
    </>
  );
}

function RequestList({ title, exchanges, direction, onAction, busy }) {
  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5">
      <h2 className="mb-4 text-lg font-semibold">{title} <span className="text-sm font-normal text-slate-400">({exchanges.length})</span></h2>
      {exchanges.length === 0 ? <p className="rounded-xl bg-slate-50 px-4 py-8 text-center text-sm text-slate-500">No {title.toLowerCase()} requests yet.</p> : (
        <div className="space-y-3">
          {exchanges.map((exchange) => {
            const person = direction === "incoming" ? exchange.requester : exchange.recipient;
            return (
              <article key={exchange._id} className="rounded-xl border border-slate-100 p-4">
                <div className="flex items-center gap-3">
                  <UserAvatar user={person} />
                  <div className="min-w-0 flex-1">
                    <Link to={`/dashboard/people/${person._id}`} className="font-semibold hover:text-indigo-700">{person.name}</Link>
                    <p className="text-xs text-slate-500">{new Date(exchange.createdAt).toLocaleDateString()}</p>
                  </div>
                  <Status status={exchange.status} />
                </div>
                <p className="mt-4 text-sm text-slate-700">
                  {direction === "incoming" ? `${person.name} offers ${exchange.offeringSkill} and wants to learn ${exchange.wantedSkill}.` : `You offered ${exchange.offeringSkill} for ${exchange.wantedSkill}.`}
                </p>
                {exchange.message && <p className="mt-2 rounded-lg bg-slate-50 p-3 text-sm text-slate-500">“{exchange.message}”</p>}
                {exchange.status === "pending" && (
                  <div className="mt-4 flex flex-wrap gap-2">
                    {direction === "incoming" ? (
                      <>
                        <button type="button" disabled={busy === exchange._id} onClick={() => onAction(exchange, "accept")} className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-2 text-sm font-semibold text-white hover:bg-emerald-700"><Check size={15} /> Accept</button>
                        <button type="button" disabled={busy === exchange._id} onClick={() => onAction(exchange, "reject")} className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-50"><X size={15} /> Decline</button>
                      </>
                    ) : (
                      <button type="button" disabled={busy === exchange._id} onClick={() => onAction(exchange, "cancel")} className="rounded-lg border border-slate-200 px-3 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-50">Cancel request</button>
                    )}
                  </div>
                )}
                {exchange.status === "accepted" && <Link to="/dashboard/sessions" className="mt-4 inline-flex items-center gap-2 text-sm font-semibold text-indigo-700"><Clock3 size={15} /> Schedule a session</Link>}
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}

function Status({ status }) {
  const tone = { pending: "bg-amber-50 text-amber-700", accepted: "bg-emerald-50 text-emerald-700", rejected: "bg-rose-50 text-rose-700", cancelled: "bg-slate-100 text-slate-500" }[status];
  return <span className={`rounded-full px-2.5 py-1 text-xs font-semibold capitalize ${tone}`}>{status}</span>;
}

export default Requests;
