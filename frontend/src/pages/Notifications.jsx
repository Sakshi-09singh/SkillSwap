import { useEffect, useState } from "react";
import { Bell, Check } from "lucide-react";
import { Link } from "react-router-dom";
import PageHeader from "../components/common/PageHeader";
import UserAvatar from "../components/common/UserAvatar";
import api from "../services/api";

function Notifications() {
  const [notifications, setNotifications] = useState([]);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function load() {
    const { data } = await api.get("/notifications");
    setNotifications(data.notifications);
  }

  useEffect(() => {
    let active = true;
    api.get("/notifications")
      .then(({ data }) => {
        if (active) setNotifications(data.notifications);
      })
      .catch((requestError) => {
        if (active) setError(requestError.response?.data?.message || "Could not load notifications.");
      });
    return () => {
      active = false;
    };
  }, []);

  async function markRead(notificationId) {
    setBusy(true);
    setError("");
    try {
      await api.patch("/notifications/read", notificationId ? { notificationId } : {});
      await load();
    } catch (requestError) {
      setError(requestError.response?.data?.message || "Could not update notifications.");
    } finally {
      setBusy(false);
    }
  }

  function destination(notification) {
    if (notification.type.startsWith("request_")) return "/dashboard/requests";
    if (notification.type.startsWith("session_")) return "/dashboard/sessions";
    if (notification.type === "message_received") {
      return notification.relatedId
        ? `/dashboard/chat?conversationId=${notification.relatedId}`
        : "/dashboard/chat";
    }
    if (notification.type === "review_received") return "/dashboard/reviews";
    return "/dashboard";
  }

  return (
    <>
      <PageHeader
        eyebrow="Stay up to date"
        title="Notifications"
        description="Exchange updates, upcoming session reminders, and reviews."
        action={<button type="button" disabled={busy} onClick={() => markRead()} className="rounded-lg border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-white disabled:opacity-50">Mark all read</button>}
      />
      {error && <p role="alert" className="mb-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}
      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
        {notifications.length === 0 ? (
          <div className="px-6 py-16 text-center"><Bell className="mx-auto text-slate-300" /><p className="mt-3 text-sm text-slate-500">You’re all caught up.</p></div>
        ) : notifications.map((notification) => (
          <article key={notification._id} className={`flex items-start gap-4 border-b border-slate-100 p-4 last:border-b-0 sm:p-5 ${notification.readAt ? "" : "bg-indigo-50/50"}`}>
            <UserAvatar user={notification.actor} size="sm" />
            <div className="min-w-0 flex-1">
              <p className="text-sm text-slate-800">{notification.message}</p>
              <time className="mt-1 block text-xs text-slate-400">{new Date(notification.createdAt).toLocaleString()}</time>
              <div className="mt-3 flex gap-4">
                <Link to={destination(notification)} className="text-sm font-semibold text-indigo-700">Open</Link>
                {!notification.readAt && <button type="button" disabled={busy} onClick={() => markRead(notification._id)} className="inline-flex items-center gap-1 text-sm font-medium text-slate-500"><Check size={14} /> Mark read</button>}
              </div>
            </div>
            {!notification.readAt && <span className="mt-2 h-2 w-2 shrink-0 rounded-full bg-indigo-600" aria-label="Unread" />}
          </article>
        ))}
      </section>
    </>
  );
}

export default Notifications;
