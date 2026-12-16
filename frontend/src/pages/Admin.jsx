import { useCallback, useEffect, useReducer, useRef, useState } from "react";
import PageHeader from "../components/common/PageHeader";
import api from "../services/api";

const analyticsLabels = [
  ["totalUsers", "Total members"],
  ["activeUsers", "Active members"],
  ["suspendedUsers", "Suspended accounts"],
  ["pendingExchanges", "Pending exchanges"],
  ["acceptedExchanges", "Accepted exchanges"],
  ["upcomingSessions", "Upcoming sessions"],
  ["pendingReports", "Reports to review"],
];

function adminDataReducer(state, action) {
  if (action.type === "loaded") {
    return { ...action.data, errorKey: "", error: "" };
  }
  if (action.type === "failed") {
    return { ...state, errorKey: action.key, error: action.message };
  }
  if (action.type === "clear-error") {
    return { ...state, errorKey: "", error: "" };
  }
  return state;
}

function Admin() {
  const [state, dispatch] = useReducer(adminDataReducer, {
    key: "",
    analytics: null,
    users: [],
    reports: [],
    pagination: null,
    errorKey: "",
    error: "",
  });
  const [userSearch, setUserSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [userPage, setUserPage] = useState(1);
  const [reportStatus, setReportStatus] = useState("pending");
  const [busy, setBusy] = useState("");
  const searchTimer = useRef(null);
  const queryKey = JSON.stringify({ debouncedSearch, userPage, reportStatus });
  const loading = state.key !== queryKey && state.errorKey !== queryKey;
  const analytics = state.key === queryKey ? state.analytics : null;
  const users = state.key === queryKey ? state.users : [];
  const reports = state.key === queryKey ? state.reports : [];
  const userPagination = state.key === queryKey ? state.pagination : null;
  const error = state.errorKey === queryKey ? state.error : "";

  useEffect(() => () => window.clearTimeout(searchTimer.current), []);

  function updateUserSearch(value) {
    setUserSearch(value);
    window.clearTimeout(searchTimer.current);
    searchTimer.current = window.setTimeout(() => {
      setDebouncedSearch(value);
      setUserPage(1);
    }, 250);
  }

  const loadAdminData = useCallback(async (active = () => true) => {
    const [analyticsResponse, userResponse, reportResponse] = await Promise.all([
      api.get("/admin/analytics"),
      api.get("/admin/users", { params: { search: debouncedSearch, page: userPage } }),
      api.get("/admin/reports", { params: { status: reportStatus } }),
    ]);
    if (!active()) return;
    dispatch({
      type: "loaded",
      data: {
        key: queryKey,
        analytics: analyticsResponse.data.analytics,
        users: userResponse.data.users,
        reports: reportResponse.data.reports,
        pagination: userResponse.data.pagination,
      },
    });
  }, [debouncedSearch, queryKey, reportStatus, userPage]);

  useEffect(() => {
    let active = true;
    loadAdminData(() => active).catch((requestError) => {
      if (!active) return;
      dispatch({
        type: "failed",
        key: queryKey,
        message: requestError.response?.data?.message || "Could not load administration data.",
      });
    });
    return () => {
      active = false;
    };
  }, [loadAdminData, queryKey]);

  async function setSuspension(user) {
    const busyKey = `user:${user._id}`;
    setBusy(busyKey);
    dispatch({ type: "clear-error" });
    try {
      await api.patch(`/admin/users/${user._id}/suspension`, { suspended: !user.isSuspended });
      await loadAdminData();
    } catch (requestError) {
      dispatch({
        type: "failed",
        key: queryKey,
        message: requestError.response?.data?.message || "Could not update this account.",
      });
    } finally {
      setBusy("");
    }
  }

  async function updateReport(report, status) {
    const busyKey = `report:${report._id}`;
    setBusy(busyKey);
    dispatch({ type: "clear-error" });
    try {
      await api.patch(`/admin/reports/${report._id}`, { status });
      await loadAdminData();
    } catch (requestError) {
      dispatch({
        type: "failed",
        key: queryKey,
        message: requestError.response?.data?.message || "Could not update this report.",
      });
    } finally {
      setBusy("");
    }
  }

  return (
    <>
      <PageHeader
        eyebrow="Platform operations"
        title="Administration"
        description="Review platform activity, manage member access, and resolve community reports."
      />
      {error && <p role="alert" className="mb-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}
      {loading ? (
        <p className="py-16 text-center text-slate-500">Loading administration data...</p>
      ) : analytics && (
        <>
          <section aria-label="Platform analytics" className="mb-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {analyticsLabels.map(([key, label]) => (
              <article key={key} className="rounded-2xl border border-slate-200 bg-white p-4">
                <p className="text-sm text-slate-500">{label}</p>
                <p className="mt-2 text-2xl font-bold text-slate-900">{analytics[key]}</p>
              </article>
            ))}
          </section>

          <section className="mb-6 rounded-2xl border border-slate-200 bg-white p-5">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <h2 className="text-lg font-semibold">Members</h2>
                <p className="mt-1 text-sm text-slate-500">Search accounts and suspend or restore access.</p>
              </div>
              <input
                type="search"
                value={userSearch}
                onChange={(event) => updateUserSearch(event.target.value)}
                placeholder="Search name or email"
                aria-label="Search members"
                className="w-full rounded-lg border border-slate-200 px-3 py-2.5 sm:max-w-sm"
              />
            </div>
            <div className="mt-4 divide-y divide-slate-100">
              {users.map((user) => (
                <article key={user._id} className="flex flex-wrap items-center gap-3 py-3">
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-semibold text-slate-900">{user.name} {user.role === "admin" && <span className="ml-1 rounded bg-violet-100 px-2 py-0.5 text-xs text-violet-700">Admin</span>}</p>
                    <p className="truncate text-sm text-slate-500">{user.email}</p>
                  </div>
                  <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${user.isSuspended ? "bg-rose-50 text-rose-700" : "bg-emerald-50 text-emerald-700"}`}>{user.isSuspended ? "Suspended" : "Active"}</span>
                  {user.role !== "admin" && (
                    <button
                      type="button"
                      disabled={busy === `user:${user._id}`}
                      onClick={() => setSuspension(user)}
                      className={`rounded-lg px-3 py-2 text-sm font-semibold disabled:opacity-50 ${user.isSuspended ? "border border-slate-200 text-slate-700 hover:bg-slate-50" : "bg-rose-600 text-white hover:bg-rose-700"}`}
                    >
                      {user.isSuspended ? "Restore" : "Suspend"}
                    </button>
                  )}
                </article>
              ))}
              {users.length === 0 && <p className="py-8 text-center text-sm text-slate-500">No members match this search.</p>}
            </div>
            {userPagination?.totalPages > 1 && (
              <nav aria-label="Member pages" className="mt-4 flex items-center justify-between border-t border-slate-100 pt-4">
                <button type="button" disabled={userPage <= 1} onClick={() => setUserPage((page) => page - 1)} className="rounded-lg border border-slate-200 px-3 py-2 text-sm font-semibold disabled:opacity-40">Previous</button>
                <span className="text-sm text-slate-500">Page {userPagination.page} of {userPagination.totalPages}</span>
                <button type="button" disabled={userPage >= userPagination.totalPages} onClick={() => setUserPage((page) => page + 1)} className="rounded-lg border border-slate-200 px-3 py-2 text-sm font-semibold disabled:opacity-40">Next</button>
              </nav>
            )}
          </section>

          <section className="rounded-2xl border border-slate-200 bg-white p-5">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <h2 className="text-lg font-semibold">Community reports</h2>
                <p className="mt-1 text-sm text-slate-500">Review member reports and record moderation outcomes.</p>
              </div>
              <label className="text-sm font-medium text-slate-600">
                Status{" "}
                <select value={reportStatus} onChange={(event) => setReportStatus(event.target.value)} className="rounded-lg border border-slate-200 px-3 py-2">
                  <option value="pending">Pending</option>
                  <option value="reviewed">Reviewed</option>
                  <option value="resolved">Resolved</option>
                </select>
              </label>
            </div>
            <div className="mt-4 space-y-3">
              {reports.map((report) => (
                <article key={report._id} className="rounded-xl border border-slate-100 p-4">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <p className="font-semibold text-slate-900">{report.reason.replaceAll("-", " ")}</p>
                      <p className="mt-1 text-sm text-slate-600">Reported: {report.reportedUser?.name || "Deleted user"} · By: {report.reporter?.name || "Deleted reporter"}</p>
                      {report.details && <p className="mt-2 text-sm leading-6 text-slate-500">{report.details}</p>}
                      {report.moderationNote && <p className="mt-2 text-sm text-slate-500">Moderator note: {report.moderationNote}</p>}
                      <p className="mt-2 text-xs text-slate-400">{new Date(report.createdAt).toLocaleString()} · {report.status}</p>
                    </div>
                    {report.status !== "resolved" && (
                      <div className="flex gap-2">
                        {report.status === "pending" && <button type="button" disabled={busy === `report:${report._id}`} onClick={() => updateReport(report, "reviewed")} className="rounded-lg border border-slate-200 px-3 py-2 text-sm font-semibold text-slate-700 disabled:opacity-50">Mark reviewed</button>}
                        <button type="button" disabled={busy === `report:${report._id}`} onClick={() => updateReport(report, "resolved")} className="rounded-lg bg-indigo-600 px-3 py-2 text-sm font-semibold text-white disabled:opacity-50">Resolve</button>
                      </div>
                    )}
                  </div>
                </article>
              ))}
              {reports.length === 0 && <p className="py-8 text-center text-sm text-slate-500">No reports in this status.</p>}
            </div>
          </section>
        </>
      )}
    </>
  );
}

export default Admin;
