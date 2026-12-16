import { useEffect, useState } from "react";
import { useDispatch } from "react-redux";
import PageHeader from "../components/common/PageHeader";
import UserAvatar from "../components/common/UserAvatar";
import { setCredentials } from "../features/auth/authSlice";
import api from "../services/api";

const emptyProfile = {
  name: "",
  bio: "",
  location: "",
  education: "",
  profession: "",
  avatarUrl: "",
  skillsToTeach: [],
  skillsToLearn: [],
  availability: [],
  learningPreferences: { format: "either", languages: [], sessionDurationMinutes: 60, timeZone: "UTC" },
};

function Profile() {
  const [profile, setProfile] = useState(emptyProfile);
  const [slot, setSlot] = useState({ day: "Monday", startTime: "09:00", endTime: "12:00" });
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const dispatch = useDispatch();

  useEffect(() => {
    api.get("/profile")
      .then(({ data }) => setProfile(data.user))
      .catch((requestError) => setError(requestError.response?.data?.message || "Could not load your profile."))
      .finally(() => setLoading(false));
  }, []);

  function updateField(field, value) {
    setProfile((current) => ({ ...current, [field]: value }));
  }

  async function saveProfile(event) {
    event.preventDefault();
    setError("");
    setMessage("");
    setSaving(true);
    try {
      const { data } = await api.patch("/profile", {
        name: profile.name,
        bio: profile.bio,
        location: profile.location,
        education: profile.education,
        profession: profile.profession,
        availability: profile.availability,
        learningPreferences: profile.learningPreferences,
      });
      setProfile(data.user);
      dispatch(setCredentials(data.user));
      setMessage("Profile saved.");
    } catch (requestError) {
      setError(requestError.response?.data?.message || "Could not save your profile.");
    } finally {
      setSaving(false);
    }
  }

  async function uploadAvatar(event) {
    const file = event.target.files?.[0];
    if (!file) return;
    setError("");
    setMessage("");
    const formData = new FormData();
    formData.append("avatar", file);
    try {
      const { data } = await api.post("/profile/avatar", formData, {
        headers: { "Content-Type": "multipart/form-data" },
      });
      setProfile(data.user);
      dispatch(setCredentials(data.user));
      setMessage("Profile picture updated.");
    } catch (requestError) {
      setError(requestError.response?.data?.message || "Could not upload this image.");
    } finally {
      event.target.value = "";
    }
  }

  function addAvailability() {
    if (slot.startTime >= slot.endTime) {
      setError("Availability end time must be after its start time.");
      return;
    }
    setProfile((current) => ({ ...current, availability: [...current.availability, slot] }));
    setError("");
  }

  if (loading) return <p className="py-16 text-center text-slate-500">Loading profile...</p>;

  return (
    <>
      <PageHeader eyebrow="Your public presence" title="Edit your profile" description="Help potential learning partners understand your background and availability." />
      {error && <Notice tone="error">{error}</Notice>}
      {message && <Notice tone="success">{message}</Notice>}

      <div className="grid gap-6 lg:grid-cols-[1fr_1.2fr]">
        <section className="h-fit rounded-2xl border border-slate-200 bg-white p-6">
          <h2 className="mb-5 text-lg font-semibold">Profile picture</h2>
          <div className="flex items-center gap-4">
            <UserAvatar user={profile} size="lg" />
            <div>
              <label className="inline-block cursor-pointer rounded-lg border border-slate-200 px-4 py-2 text-sm font-semibold hover:bg-slate-50">
                Upload image
                <input type="file" accept="image/png,image/jpeg,image/webp" onChange={uploadAvatar} className="sr-only" />
              </label>
              <p className="mt-2 text-xs text-slate-500">JPG, PNG, or WebP; maximum 5 MB.</p>
            </div>
          </div>
          <div className="mt-7">
            <div className="flex justify-between text-sm"><span>Profile completion</span><strong>{profile.profileCompletion || 0}%</strong></div>
            <div className="mt-2 h-2 rounded-full bg-slate-100">
              <div className="h-2 rounded-full bg-indigo-600" style={{ width: `${profile.profileCompletion || 0}%` }} />
            </div>
          </div>
          <div className="mt-7 space-y-4">
            <div>
              <h3 className="text-sm font-semibold">Skills I can teach</h3>
              <p className="mt-1 text-sm text-slate-500">{profile.skillsToTeach.map((skill) => skill.name).join(", ") || "Add skills on the My skills page."}</p>
            </div>
            <div>
              <h3 className="text-sm font-semibold">Skills I want to learn</h3>
              <p className="mt-1 text-sm text-slate-500">{profile.skillsToLearn.map((skill) => skill.name).join(", ") || "Add skills on the My skills page."}</p>
            </div>
          </div>
        </section>

        <form onSubmit={saveProfile} className="space-y-6">
          <section className="rounded-2xl border border-slate-200 bg-white p-6">
            <h2 className="mb-5 text-lg font-semibold">About you</h2>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Name" value={profile.name} maxLength={80} onChange={(value) => updateField("name", value)} required />
              <Field label="Location" value={profile.location} maxLength={120} onChange={(value) => updateField("location", value)} />
              <Field label="Profession" value={profile.profession} maxLength={160} onChange={(value) => updateField("profession", value)} />
              <Field label="Education" value={profile.education} maxLength={160} onChange={(value) => updateField("education", value)} />
              <label className="sm:col-span-2">
                <span className="mb-1.5 block text-sm font-medium">Bio</span>
                <textarea value={profile.bio} maxLength={500} onChange={(event) => updateField("bio", event.target.value)} rows={4} className="w-full rounded-xl border border-slate-200 px-3 py-2.5 outline-none focus:border-indigo-500 focus:ring-4 focus:ring-indigo-100" placeholder="What are you excited to teach or learn?" />
                <span className="mt-1 block text-right text-xs text-slate-400">{profile.bio.length}/500</span>
              </label>
            </div>
          </section>

          <section className="rounded-2xl border border-slate-200 bg-white p-6">
            <h2 className="mb-4 text-lg font-semibold">Learning preferences</h2>
            <div className="grid gap-4 sm:grid-cols-2">
              <label>
                <span className="mb-1.5 block text-sm font-medium">Session format</span>
                <select value={profile.learningPreferences?.format || "either"} onChange={(event) => updateField("learningPreferences", { ...profile.learningPreferences, format: event.target.value })} className="w-full rounded-xl border border-slate-200 px-3 py-2.5">
                  <option value="either">Either</option><option value="online">Online</option><option value="in-person">In person</option>
                </select>
              </label>
              <label>
                <span className="mb-1.5 block text-sm font-medium">Preferred session length</span>
                <select value={profile.learningPreferences?.sessionDurationMinutes || 60} onChange={(event) => updateField("learningPreferences", { ...profile.learningPreferences, sessionDurationMinutes: Number(event.target.value) })} className="w-full rounded-xl border border-slate-200 px-3 py-2.5">
                  {[30, 45, 60, 90].map((minutes) => <option key={minutes} value={minutes}>{minutes} minutes</option>)}
                </select>
              </label>
              <Field label="Languages (comma-separated)" value={(profile.learningPreferences?.languages || []).join(", ")} onChange={(value) => updateField("learningPreferences", { ...profile.learningPreferences, languages: value.split(",").map((language) => language.trim()).filter(Boolean) })} />
              <Field label="Time zone" value={profile.learningPreferences?.timeZone || "UTC"} maxLength={60} onChange={(value) => updateField("learningPreferences", { ...profile.learningPreferences, timeZone: value })} />
            </div>
          </section>

          <section className="rounded-2xl border border-slate-200 bg-white p-6">
            <h2 className="mb-4 text-lg font-semibold">Availability</h2>
            <div className="grid gap-3 sm:grid-cols-[1fr_1fr_1fr_auto]">
              <select value={slot.day} onChange={(event) => setSlot({ ...slot, day: event.target.value })} className="rounded-lg border border-slate-200 px-3 py-2">
                {["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"].map((day) => <option key={day}>{day}</option>)}
              </select>
              <input aria-label="Availability start time" type="time" value={slot.startTime} onChange={(event) => setSlot({ ...slot, startTime: event.target.value })} className="rounded-lg border border-slate-200 px-3 py-2" />
              <input aria-label="Availability end time" type="time" value={slot.endTime} onChange={(event) => setSlot({ ...slot, endTime: event.target.value })} className="rounded-lg border border-slate-200 px-3 py-2" />
              <button type="button" onClick={addAvailability} className="rounded-lg bg-slate-100 px-4 py-2 text-sm font-semibold hover:bg-slate-200">Add</button>
            </div>
            <ul className="mt-4 space-y-2">
              {profile.availability.map((item, index) => (
                <li key={`${item.day}-${item.startTime}-${index}`} className="flex items-center justify-between rounded-lg bg-slate-50 px-3 py-2 text-sm">
                  <span>{item.day}, {item.startTime}–{item.endTime}</span>
                  <button type="button" onClick={() => updateField("availability", profile.availability.filter((_, itemIndex) => itemIndex !== index))} className="text-sm font-medium text-rose-600">Remove</button>
                </li>
              ))}
            </ul>
          </section>

          <button type="submit" disabled={saving} className="rounded-xl bg-indigo-600 px-5 py-3 font-semibold text-white hover:bg-indigo-700 disabled:opacity-60">{saving ? "Saving..." : "Save profile"}</button>
        </form>
      </div>
    </>
  );
}

function Field({ label, value, onChange, maxLength, required = false }) {
  return (
    <label>
      <span className="mb-1.5 block text-sm font-medium">{label}</span>
      <input value={value || ""} maxLength={maxLength} required={required} onChange={(event) => onChange(event.target.value)} className="w-full rounded-xl border border-slate-200 px-3 py-2.5 outline-none focus:border-indigo-500 focus:ring-4 focus:ring-indigo-100" />
    </label>
  );
}

function Notice({ tone, children }) {
  return <p role={tone === "error" ? "alert" : "status"} className={`mb-5 rounded-xl border px-4 py-3 text-sm ${tone === "error" ? "border-red-200 bg-red-50 text-red-700" : "border-emerald-200 bg-emerald-50 text-emerald-800"}`}>{children}</p>;
}

export default Profile;
