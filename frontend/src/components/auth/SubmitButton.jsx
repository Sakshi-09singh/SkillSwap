import { ArrowRight, LoaderCircle } from "lucide-react";

function SubmitButton({ loading, children }) {
  return (
    <button
      type="submit"
      disabled={loading}
      className="flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 px-5 py-3 font-semibold text-white shadow-sm transition hover:bg-indigo-700 focus:outline-none focus:ring-4 focus:ring-indigo-200 disabled:cursor-not-allowed disabled:opacity-60"
    >
      {loading ? <LoaderCircle size={18} className="animate-spin" /> : children}
      {!loading && <ArrowRight size={17} />}
    </button>
  );
}

export default SubmitButton;
