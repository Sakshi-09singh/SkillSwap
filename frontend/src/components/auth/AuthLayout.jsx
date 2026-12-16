import { Link } from "react-router-dom";
import { ArrowLeft, Sparkles } from "lucide-react";

function AuthLayout({ children, eyebrow, title, description }) {
  return (
    <main className="min-h-screen bg-slate-50 text-slate-900">
      <div className="mx-auto grid min-h-screen max-w-7xl lg:grid-cols-[1fr_1fr]">
        <aside className="relative hidden overflow-hidden bg-indigo-700 px-12 py-10 text-white lg:flex lg:flex-col lg:justify-between">
          <div className="absolute -right-32 -top-32 h-96 w-96 rounded-full bg-indigo-500/50 blur-3xl" />
          <div className="absolute -bottom-40 -left-24 h-96 w-96 rounded-full bg-violet-500/40 blur-3xl" />
          <Link to="/" className="relative inline-flex items-center gap-2 text-xl font-bold">
            <span className="grid h-10 w-10 place-items-center rounded-xl bg-white/15">
              <Sparkles size={21} />
            </span>
            SkillSwap
          </Link>
          <div className="relative max-w-lg pb-8">
            <p className="mb-5 text-sm font-semibold uppercase tracking-[0.2em] text-indigo-200">
              Learn by sharing
            </p>
            <h2 className="text-5xl font-semibold leading-tight">
              Your next skill starts with a conversation.
            </h2>
            <p className="mt-6 max-w-md text-lg leading-8 text-indigo-100">
              Meet people who know what you want to learn, and share what you already know.
            </p>
          </div>
          <p className="relative text-sm text-indigo-200">A community built on curiosity.</p>
        </aside>

        <section className="flex items-center justify-center px-5 py-10 sm:px-10">
          <div className="w-full max-w-md">
            <Link to="/" className="mb-10 inline-flex items-center gap-2 text-sm font-medium text-slate-500 hover:text-indigo-700">
              <ArrowLeft size={16} />
              Back to home
            </Link>
            <div className="mb-8">
              <p className="mb-3 text-sm font-semibold uppercase tracking-[0.16em] text-indigo-600">{eyebrow}</p>
              <h1 className="text-3xl font-semibold tracking-tight">{title}</h1>
              <p className="mt-2 leading-6 text-slate-500">{description}</p>
            </div>
            {children}
          </div>
        </section>
      </div>
    </main>
  );
}

export default AuthLayout;
