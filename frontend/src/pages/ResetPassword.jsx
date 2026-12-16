import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import AuthLayout from "../components/auth/AuthLayout";
import PasswordField from "../components/auth/PasswordField";
import SubmitButton from "../components/auth/SubmitButton";
import api from "../services/api";

function ResetPassword() {
  const { token } = useParams();
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");
    setMessage("");

    if (password.length < 8 || new TextEncoder().encode(password).length > 72) {
      setError("Password must be at least 8 characters and no more than 72 bytes.");
      return;
    }
    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    setLoading(true);
    try {
      const { data } = await api.post(`/auth/reset-password/${encodeURIComponent(token)}`, { password });
      setMessage(data.message);
    } catch (requestError) {
      setError(requestError.response?.data?.message || "Unable to reset your password. Check your connection and try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthLayout
      eyebrow="Secure your account"
      title="Choose a new password"
      description="Create a new password to get back into your SkillSwap account."
    >
      <form onSubmit={handleSubmit} className="space-y-5" noValidate>
        {error && <p role="alert" className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}
        {message ? (
          <div role="status" className="space-y-4 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-4 text-sm text-emerald-800">
            <p>{message}</p>
            <Link to="/login" className="inline-block font-semibold text-indigo-700 hover:text-indigo-800">Continue to sign in</Link>
          </div>
        ) : (
          <>
            <PasswordField
              id="password"
              label="New password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              autoComplete="new-password"
              maxLength={72}
            />
            <PasswordField
              id="confirmPassword"
              label="Confirm new password"
              value={confirmPassword}
              onChange={(event) => setConfirmPassword(event.target.value)}
              autoComplete="new-password"
              maxLength={72}
            />
            <p className="text-xs leading-5 text-slate-500">Use at least 8 characters.</p>
            <SubmitButton loading={loading}>Reset password</SubmitButton>
          </>
        )}
      </form>
      {!message && (
        <p className="mt-7 text-center text-sm text-slate-500">
          <Link to="/login" className="font-semibold text-indigo-600 hover:text-indigo-700">Back to sign in</Link>
        </p>
      )}
    </AuthLayout>
  );
}

export default ResetPassword;
