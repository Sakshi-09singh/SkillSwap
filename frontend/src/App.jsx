import { useEffect } from "react";
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { logout, setCredentials, setLoading, setSessionError } from "./features/auth/authSlice";
import api from "./services/api";
import Dashboard from "./pages/Dashboard";
import Admin from "./pages/Admin";
import Chat from "./pages/Chat";
import Discover from "./pages/Discover";
import Notifications from "./pages/Notifications";
import PersonProfile from "./pages/PersonProfile";
import Profile from "./pages/Profile";
import ForgotPassword from "./pages/ForgotPassword";
import Home from "./pages/Home";
import Login from "./pages/Login";
import Register from "./pages/Register";
import Requests from "./pages/Requests";
import Reviews from "./pages/Reviews";
import ResetPassword from "./pages/ResetPassword";
import Sessions from "./pages/Sessions";
import Settings from "./pages/Settings";
import Skills from "./pages/Skills";
import WorkspaceLayout from "./components/layout/WorkspaceLayout";

function ProtectedRoute({ children }) {
  const { isAuthenticated, loading, sessionError } = useSelector((state) => state.auth);

  if (loading) {
    return <div className="grid min-h-screen place-items-center text-slate-600">Checking your session...</div>;
  }
  if (sessionError) {
    return (
      <div className="grid min-h-screen place-items-center px-5 text-center">
        <div>
          <p role="alert" className="font-medium text-red-700">{sessionError}</p>
          <button type="button" onClick={() => window.location.reload()} className="mt-4 font-semibold text-indigo-700">
            Try again
          </button>
        </div>
      </div>
    );
  }

  return isAuthenticated ? children : <Navigate to="/login" replace />;
}

function AppRoutes() {
  const dispatch = useDispatch();

  useEffect(() => {
    let active = true;

    api.get("/auth/me")
      .then(({ data }) => {
        if (active) dispatch(setCredentials(data.user));
      })
      .catch((error) => {
        if (!active) return;
        if (error.response?.status === 401) {
          dispatch(logout());
          return;
        }
        dispatch(setSessionError(
          error.response?.data?.message || "Could not verify your session. Check that the backend is running."
        ));
        dispatch(setLoading(false));
      });

    return () => {
      active = false;
    };
  }, [dispatch]);

  return (
    <Routes>
      <Route path="/" element={<Home />} />
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />
      <Route path="/forgot-password" element={<ForgotPassword />} />
      <Route path="/reset-password/:token" element={<ResetPassword />} />
      <Route
        path="/dashboard"
        element={(
          <ProtectedRoute>
            <WorkspaceLayout />
          </ProtectedRoute>
        )}
      >
        <Route index element={<Dashboard />} />
        <Route path="admin" element={<Admin />} />
        <Route path="profile" element={<Profile />} />
        <Route path="skills" element={<Skills />} />
        <Route path="discover" element={<Discover />} />
        <Route path="people/:userId" element={<PersonProfile />} />
        <Route path="requests" element={<Requests />} />
        <Route path="sessions" element={<Sessions />} />
        <Route path="chat" element={<Chat />} />
        <Route path="reviews" element={<Reviews />} />
        <Route path="notifications" element={<Notifications />} />
        <Route path="settings" element={<Settings />} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

function App() {
  return (
    <BrowserRouter>
      <AppRoutes />
    </BrowserRouter>
  );
}

export default App;