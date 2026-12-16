import { useEffect, useState } from "react";
import { Link, NavLink, Outlet, useNavigate } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import {
  Bell,
  BookOpen,
  CalendarDays,
  Compass,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageCircle,
  Settings,
  ShieldCheck,
  Sparkles,
  Star,
  Users,
  UserRound,
  X,
} from "lucide-react";
import { logout } from "../../features/auth/authSlice";
import api from "../../services/api";

const navigation = [
  { to: "/dashboard", label: "Overview", icon: LayoutDashboard, end: true },
  { to: "/dashboard/profile", label: "Profile", icon: UserRound },
  { to: "/dashboard/skills", label: "My skills", icon: BookOpen },
  { to: "/dashboard/discover", label: "Discover", icon: Compass },
  { to: "/dashboard/requests", label: "Requests", icon: Users },
  { to: "/dashboard/chat", label: "Chat", icon: MessageCircle },
  { to: "/dashboard/sessions", label: "Sessions", icon: CalendarDays },
  { to: "/dashboard/reviews", label: "Reviews", icon: Star },
  { to: "/dashboard/notifications", label: "Notifications", icon: Bell },
  { to: "/dashboard/settings", label: "Settings", icon: Settings },
  { to: "/dashboard/admin", label: "Admin", icon: ShieldCheck, adminOnly: true },
];

function WorkspaceLayout() {
  const user = useSelector((state) => state.auth.user);
  const visibleNavigation = navigation.filter((item) => !item.adminOnly || user?.role === "admin");
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const [unreadCount, setUnreadCount] = useState(0);
  const [error, setError] = useState("");
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    if (!menuOpen) return undefined;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    function closeOnEscape(event) {
      if (event.key === "Escape") setMenuOpen(false);
    }

    window.addEventListener("keydown", closeOnEscape);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", closeOnEscape);
    };
  }, [menuOpen]);

  useEffect(() => {
    let active = true;
    const loadNotifications = () => api.get("/notifications")
      .then(({ data }) => {
        if (active) setUnreadCount(data.unreadCount);
      })
      .catch(() => {
        if (active) setError("Notifications could not be refreshed.");
      });

    loadNotifications();
    const interval = window.setInterval(loadNotifications, 60_000);
    return () => {
      active = false;
      window.clearInterval(interval);
    };
  }, []);

  async function handleLogout() {
    setError("");
    try {
      await api.post("/auth/logout");
      dispatch(logout());
      navigate("/", { replace: true });
    } catch (requestError) {
      setError(requestError.response?.data?.message || "Unable to log out. Please try again.");
    }
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <header className="sticky top-0 z-20 border-b border-slate-200 bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMenuOpen(true)}
              aria-label="Open navigation"
              aria-expanded={menuOpen}
              aria-controls={menuOpen ? "workspace-navigation" : undefined}
              className="grid h-10 w-10 place-items-center rounded-lg text-slate-600 transition hover:bg-slate-100 hover:text-indigo-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600"
            >
              <Menu size={20} />
            </button>
            <Link to="/dashboard" className="inline-flex shrink-0 items-center gap-2 text-lg font-bold text-indigo-700">
              <Sparkles size={20} />
              SkillSwap
            </Link>
          </div>
          <div className="flex items-center gap-3">
            <span className="hidden text-sm font-medium text-slate-600 sm:inline">{user?.name}</span>
            <button type="button" onClick={handleLogout} className="inline-flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100">
              <LogOut size={16} />
              <span className="hidden sm:inline">Sign out</span>
            </button>
          </div>
        </div>
      </header>
      {menuOpen && (
        <div className="fixed inset-0 z-40">
          <button
            type="button"
            aria-label="Close navigation"
            onClick={() => setMenuOpen(false)}
            className="absolute inset-0 h-full w-full cursor-default bg-slate-950/30"
          />
          <aside
            id="workspace-navigation"
            role="dialog"
            aria-modal="true"
            aria-label="Main navigation"
            className="absolute inset-y-0 left-0 flex w-[min(20rem,85vw)] flex-col border-r border-slate-200 bg-white shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
              <Link
                to="/dashboard"
                onClick={() => setMenuOpen(false)}
                className="inline-flex items-center gap-2 text-lg font-bold text-indigo-700"
              >
                <Sparkles size={20} />
                SkillSwap
              </Link>
              <button
                type="button"
                onClick={() => setMenuOpen(false)}
                aria-label="Close navigation"
                className="grid h-9 w-9 place-items-center rounded-lg text-slate-500 transition hover:bg-slate-100 hover:text-slate-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600"
              >
                <X size={18} />
              </button>
            </div>
            <nav aria-label="Main navigation" className="flex flex-col gap-1 overflow-y-auto overscroll-contain p-3">
              {visibleNavigation.map(({ to, label, icon: Icon, end }) => (
                <NavLink
                  key={to}
                  to={to}
                  end={end}
                  onClick={() => setMenuOpen(false)}
                  className={({ isActive }) => `relative inline-flex items-center gap-3 rounded-lg px-3 py-3 text-sm font-medium transition ${isActive ? "bg-indigo-50 text-indigo-700" : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"}`}
                >
                  <Icon size={18} />
                  <span className="flex-1">{label}</span>
                  {label === "Notifications" && unreadCount > 0 && (
                    <span className="grid h-5 min-w-5 place-items-center rounded-full bg-rose-500 px-1 text-[11px] font-bold text-white">{unreadCount}</span>
                  )}
                </NavLink>
              ))}
            </nav>
          </aside>
        </div>
      )}
      <main className="mx-auto max-w-7xl px-4 py-7 sm:px-6 sm:py-10">
        {error && <p role="status" className="mb-5 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">{error}</p>}
        <Outlet />
      </main>
    </div>
  );
}

export default WorkspaceLayout;
