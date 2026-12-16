import { useEffect, useState } from "react";
import { useDispatch } from "react-redux";
import { useNavigate } from "react-router-dom";
import PageHeader from "../components/common/PageHeader";
import PasswordField from "../components/auth/PasswordField";
import { logout } from "../features/auth/authSlice";
import api from "../services/api";

const defaultNotificationPreferences = {
  exchangeUpdates: true,
  messages: true,
  sessions: true,
  reviews: true,
};

function Settings() {
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [deletePassword, setDeletePassword] = useState("");
  const [notificationPreferences, setNotificationPreferences] = useState(defaultNotificationPreferences);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [saving, setSaving] = useState(false);
  const [savingPreferences, setSavingPreferences] = useState(false);
  const dispatch = useDispatch();
  const navigate = useNavigate();

  useEffect(() => {
    api.get("/profile")
      .then(({ data }) => {
        setNotificationPreferences({
          ...defaultNotificationPreferences,
          ...data.user.notificationPreferences,
        });
      })
      .catch((requestError) => {
        setError(requestError.response?.data?.message || "Could not load notification preferences.");
      });
  }, []);

  async function changePassword(event) {
    event.preventDefault();
    setError("");
    setMessage("");
    if (newPassword.length < 8 || new TextEncoder().encode(newPassword).length > 72) {
      setError("New password must be at least 8 characters and no more than 72 bytes.");
      return;
    }
    if (newPassword !== confirmPassword) {
      setError("New passwords do not match.");
      return;
    }

    setSaving(true);
    try {
      const { data } = await api.post("/account/change-password", { currentPassword, newPassword });
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      setMessage(data.message);
    } catch (requestError) {
      setError(requestError.response?.data?.message || "Could not change your password.");
    } finally {
      setSaving(false);
    }
  }

  async function deleteAccount(event) {
    event.preventDefault();
    setError("");
    setSaving(true);
    try {
      await api.delete("/account", { data: { password: deletePassword } });
      dispatch(logout());
      navigate("/", { replace: true });
    } catch (requestError) {
      setError(requestError.response?.data?.message || "Could not delete your account.");
    } finally {
      setSaving(false);
    }
  }

  async function saveNotificationPreferences(event) {
    event.preventDefault();
    setError("");
    setMessage("");
    setSavingPreferences(true);
    try {
      const { data } = await api.patch("/account/notification-preferences", notificationPreferences);
      setNotificationPreferences(data.notificationPreferences);
      setMessage("Notification preferences saved.");
    } catch (requestError) {
      setError(requestError.response?.data?.message || "Could not save notification preferences.");
    } finally {
      setSavingPreferences(false);
    }
  }

  return (
    <>
      <PageHeader eyebrow="Account security" title="Settings" description="Change your password or permanently delete your SkillSwap account." />
      {error && <p role="alert" className="mb-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}
      {message && <p role="status" className="mb-5 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">{message}</p>}

      <form onSubmit={saveNotificationPreferences} className="mb-6 rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
        <div>
          <h2 className="text-lg font-semibold">Notification preferences</h2>
          <p className="mt-1 text-sm text-slate-500">Choose which activity updates you want to receive.</p>
        </div>
        <div className="mt-5 grid gap-3 sm:grid-cols-2">
          {[
            ["exchangeUpdates", "Skill exchange updates"],
            ["messages", "New messages"],
            ["sessions", "Learning sessions and reminders"],
            ["reviews", "Reviews"],
          ].map(([key, label]) => (
            <label key={key} className="flex items-center gap-3 rounded-xl border border-slate-100 p-3 text-sm font-medium text-slate-700">
              <input
                type="checkbox"
                checked={notificationPreferences[key]}
                onChange={(event) => setNotificationPreferences((current) => ({ ...current, [key]: event.target.checked }))}
                className="size-4 accent-indigo-600"
              />
              {label}
            </label>
          ))}
        </div>
        <button type="submit" disabled={savingPreferences} className="mt-5 rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-50">{savingPreferences ? "Saving..." : "Save preferences"}</button>
      </form>

      <div className="grid gap-6 lg:grid-cols-2">
        <form onSubmit={changePassword} className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
          <div><h2 className="text-lg font-semibold">Change password</h2><p className="mt-1 text-sm text-slate-500">Use your current password to set a new one.</p></div>
          <PasswordField id="currentPassword" label="Current password" value={currentPassword} onChange={(event) => setCurrentPassword(event.target.value)} autoComplete="current-password" />
          <PasswordField id="newPassword" label="New password" value={newPassword} onChange={(event) => setNewPassword(event.target.value)} autoComplete="new-password" maxLength={72} />
          <PasswordField id="confirmPassword" label="Confirm new password" value={confirmPassword} onChange={(event) => setConfirmPassword(event.target.value)} autoComplete="new-password" maxLength={72} />
          <button type="submit" disabled={saving} className="rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-50">{saving ? "Saving..." : "Update password"}</button>
        </form>

        <form onSubmit={deleteAccount} className="space-y-4 rounded-2xl border border-rose-200 bg-white p-5 sm:p-6">
          <div><h2 className="text-lg font-semibold text-rose-700">Delete account</h2><p className="mt-1 text-sm leading-6 text-slate-500">This permanently removes your profile, exchanges, sessions, messages, and reviews.</p></div>
          <PasswordField id="deletePassword" label="Confirm your password" value={deletePassword} onChange={(event) => setDeletePassword(event.target.value)} autoComplete="current-password" />
          <button type="submit" disabled={saving || !deletePassword} className="rounded-lg bg-rose-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-rose-700 disabled:opacity-50">{saving ? "Working..." : "Delete my account"}</button>
        </form>
      </div>
    </>
  );
}

export default Settings;
