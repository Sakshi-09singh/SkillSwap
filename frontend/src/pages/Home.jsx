import { useSelector } from "react-redux";
import { Link } from "react-router-dom";
import {
  ArrowDown,
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  BriefcaseBusiness,
  Check,
  Code2,
  GraduationCap,
  Languages,
  Palette,
  Repeat2,
  Sparkles,
  UsersRound,
} from "lucide-react";

const categories = [
  { name: "Programming", examples: "React, Python, JavaScript", Icon: Code2, color: "bg-violet-100 text-violet-700" },
  { name: "Design", examples: "Figma, UI/UX, illustration", Icon: Palette, color: "bg-rose-100 text-rose-700" },
  { name: "Languages", examples: "English, Spanish, French", Icon: Languages, color: "bg-amber-100 text-amber-700" },
  { name: "Business", examples: "Marketing, public speaking", Icon: BriefcaseBusiness, color: "bg-emerald-100 text-emerald-700" },
];

const steps = [
  {
    number: "01",
    title: "Share what you know",
    description: "Add the skills you can teach and what you'd like to learn.",
    Icon: BookOpen,
  },
  {
    number: "02",
    title: "Find your kind of match",
    description: "Discover people whose skills complement yours.",
    Icon: UsersRound,
  },
  {
    number: "03",
    title: "Learn by exchanging",
    description: "Send a request, plan a session, and grow together.",
    Icon: GraduationCap,
  },
];

function Home() {
  const isAuthenticated = useSelector((state) => state.auth.isAuthenticated);
  const startPath = isAuthenticated ? "/dashboard/discover" : "/register";

  return (
    <div className="min-h-screen overflow-hidden bg-[#fbfaf8] text-slate-900">
      <header className="sticky top-0 z-20 border-b border-slate-200/70 bg-[#fbfaf8]/90 backdrop-blur-xl">
        <nav aria-label="Main navigation" className="mx-auto flex max-w-7xl items-center justify-between px-5 py-4 sm:px-8">
          <Link to="/" className="flex items-center gap-2.5" aria-label="SkillSwap home">
            <span className="grid size-10 place-items-center rounded-xl bg-violet-600 text-white shadow-lg shadow-violet-200">
              <Repeat2 size={21} strokeWidth={2.5} aria-hidden="true" />
            </span>
            <span className="text-xl font-extrabold tracking-tight text-slate-900">Skill<span className="text-violet-600">Swap</span></span>
          </Link>

          <div className="hidden items-center gap-8 md:flex">
            <a href="#explore" className="text-sm font-semibold text-slate-600 transition hover:text-violet-700">Explore skills</a>
            <a href="#how-it-works" className="text-sm font-semibold text-slate-600 transition hover:text-violet-700">How it works</a>
          </div>

          <div className="flex items-center gap-3">
            {!isAuthenticated && (
              <Link to="/login" className="hidden rounded-xl px-4 py-2.5 text-sm font-bold text-slate-700 transition hover:bg-white sm:inline-flex">
                Sign in
              </Link>
            )}
            <Link
              to={isAuthenticated ? "/dashboard" : "/register"}
              className="inline-flex items-center gap-2 rounded-xl bg-violet-600 px-4 py-2.5 text-sm font-bold text-white shadow-md shadow-violet-200 transition hover:-translate-y-0.5 hover:bg-violet-700 sm:px-5"
            >
              {isAuthenticated ? "Go to dashboard" : "Join for free"}
              <ArrowRight size={16} aria-hidden="true" />
            </Link>
          </div>
        </nav>
      </header>

      <main>
        <section className="relative">
          <div className="pointer-events-none absolute -left-36 top-12 size-96 rounded-full bg-violet-200/40 blur-3xl" />
          <div className="pointer-events-none absolute -right-32 bottom-0 size-96 rounded-full bg-amber-100/60 blur-3xl" />
          <div className="relative mx-auto grid max-w-7xl items-center gap-14 px-5 py-16 sm:px-8 sm:py-20 lg:grid-cols-[1.05fr_0.95fr] lg:gap-16 lg:py-24">
            <div className="max-w-2xl">
              <div className="mb-7 inline-flex items-center gap-2 rounded-full border border-violet-200 bg-white/80 px-3.5 py-2 text-sm font-semibold text-violet-800 shadow-sm">
                <Sparkles size={16} className="text-violet-600" aria-hidden="true" />
                A community where everyone has something to teach
              </div>
              <h1 className="text-4xl font-black leading-[1.08] tracking-[-0.055em] text-slate-950 sm:text-6xl lg:text-[4.35rem]">
                Your next skill is one{" "}
                <span className="relative whitespace-normal text-violet-600 sm:whitespace-nowrap">
                  conversation
                  <span className="absolute -bottom-1 left-0 -z-10 h-3 w-full -rotate-1 rounded-full bg-amber-200/80" />
                </span>{" "}
                away.
              </h1>
              <p className="mt-6 max-w-xl text-lg leading-8 text-slate-600 sm:text-xl">
                Teach what you know. Learn what you love. Meet people who make
                both happen—no money, just a fair exchange.
              </p>
              <div className="mt-8 flex flex-col gap-3 sm:flex-row">
                <Link
                  to={startPath}
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-violet-600 px-6 py-3.5 font-bold text-white shadow-lg shadow-violet-200 transition hover:-translate-y-0.5 hover:bg-violet-700"
                >
                  Find your match
                  <ArrowRight size={18} aria-hidden="true" />
                </Link>
                <a
                  href="#how-it-works"
                  className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white/80 px-6 py-3.5 font-bold text-slate-700 transition hover:border-violet-200 hover:bg-white"
                >
                  See how it works
                  <ArrowDown size={17} aria-hidden="true" />
                </a>
              </div>
              <div className="mt-7 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm font-medium text-slate-500">
                <span className="inline-flex items-center gap-1.5"><Check size={16} className="text-emerald-600" aria-hidden="true" /> Free to join</span>
                <span className="inline-flex items-center gap-1.5"><Check size={16} className="text-emerald-600" aria-hidden="true" /> Learn at your pace</span>
                <span className="inline-flex items-center gap-1.5"><Check size={16} className="text-emerald-600" aria-hidden="true" /> Give a skill, get a skill</span>
              </div>
            </div>

            <div className="relative mx-auto w-full max-w-[530px]">
              <div className="absolute -right-3 -top-5 z-10 hidden items-center gap-2 rounded-2xl border border-slate-100 bg-white px-4 py-3 shadow-xl shadow-slate-200/70 sm:flex">
                <span className="grid size-9 place-items-center rounded-xl bg-emerald-100 text-emerald-700">
                  <Sparkles size={18} aria-hidden="true" />
                </span>
                <span>
                  <span className="block text-xs font-medium text-slate-500">A great fit</span>
                  <span className="block text-sm font-bold text-slate-900">Skills go both ways</span>
                </span>
              </div>

              <div className="rounded-[2rem] border border-white bg-white/90 p-4 shadow-2xl shadow-violet-200/50 sm:p-6">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <p className="text-sm font-bold text-slate-900">A skill swap, both ways</p>
                    <p className="mt-1 text-xs text-slate-500">Example match</p>
                  </div>
                  <span className="rounded-full bg-emerald-50 px-3 py-1.5 text-xs font-bold text-emerald-700">Mutual match</span>
                </div>

                <div className="mt-5 rounded-2xl bg-[#f7f5ff] p-4 sm:p-5">
                  <div className="flex items-center gap-3">
                    <div className="grid size-12 shrink-0 place-items-center rounded-2xl bg-violet-200 text-sm font-black text-violet-800">You</div>
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">You can teach</p>
                      <p className="mt-1 truncate font-bold text-slate-900">JavaScript</p>
                    </div>
                    <span className="grid size-9 place-items-center rounded-full bg-white text-violet-600 shadow-sm">
                      <ArrowUpRight size={17} aria-hidden="true" />
                    </span>
                  </div>
                  <div className="my-4 ml-6 h-5 border-l-2 border-dashed border-violet-300" />
                  <div className="flex items-center gap-3">
                    <div className="grid size-12 shrink-0 place-items-center rounded-2xl bg-amber-100 text-amber-800">
                      <Palette size={21} aria-hidden="true" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">You want to learn</p>
                      <p className="mt-1 truncate font-bold text-slate-900">UI/UX Design</p>
                    </div>
                    <span className="grid size-9 place-items-center rounded-full bg-white text-amber-600 shadow-sm">
                      <ArrowUpRight size={17} aria-hidden="true" />
                    </span>
                  </div>
                </div>

                <div className="mt-4 flex items-center gap-3 rounded-2xl border border-slate-100 bg-white p-4">
                  <div className="grid size-11 shrink-0 place-items-center rounded-full bg-gradient-to-br from-amber-200 to-rose-200 text-sm font-extrabold text-rose-900">M</div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-bold text-slate-900">A person to learn with</p>
                    <p className="mt-1 text-sm text-slate-500">Teaches UI/UX · wants JavaScript</p>
                  </div>
                  <span className="rounded-lg bg-violet-50 px-2.5 py-1.5 text-xs font-bold text-violet-700">Good fit</span>
                </div>

                <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-4">
                  <span className="flex items-center gap-2 text-sm font-semibold text-slate-600">
                    <Repeat2 size={17} className="text-violet-600" aria-hidden="true" />
                    Share knowledge. Grow together.
                  </span>
                  <span className="grid size-9 place-items-center rounded-full bg-violet-600 text-white">
                    <ArrowRight size={17} aria-hidden="true" />
                  </span>
                </div>
              </div>
              <p className="mt-3 text-center text-xs text-slate-500">Illustrative example — your matches depend on your skills.</p>
            </div>
          </div>
        </section>

        <section id="explore" className="scroll-mt-24 border-y border-slate-200/70 bg-white/70">
          <div className="mx-auto max-w-7xl px-5 py-16 sm:px-8 sm:py-20">
            <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
              <div>
                <p className="text-sm font-bold uppercase tracking-[0.16em] text-violet-600">Explore possibilities</p>
                <h2 className="mt-3 text-3xl font-black tracking-tight text-slate-950 sm:text-4xl">What would you love to learn?</h2>
                <p className="mt-3 max-w-2xl text-slate-600">From your first line of code to a new language, find a skill—and someone happy to share it.</p>
              </div>
              <Link to={startPath} className="inline-flex shrink-0 items-center gap-2 font-bold text-violet-700 transition hover:gap-3">
                Explore all skills <ArrowRight size={17} aria-hidden="true" />
              </Link>
            </div>

            <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {categories.map(({ name, examples, Icon, color }) => (
                <Link
                  key={name}
                  to={startPath}
                  className="group rounded-2xl border border-slate-200/80 bg-white p-5 transition hover:-translate-y-1 hover:border-violet-200 hover:shadow-xl hover:shadow-violet-100/70"
                >
                  <span className={`grid size-12 place-items-center rounded-2xl ${color}`}>
                    <Icon size={22} aria-hidden="true" />
                  </span>
                  <span className="mt-5 flex items-center justify-between gap-2">
                    <span className="font-bold text-slate-900">{name}</span>
                    <ArrowUpRight size={17} className="text-slate-400 transition group-hover:text-violet-600" aria-hidden="true" />
                  </span>
                  <span className="mt-2 block text-sm leading-6 text-slate-500">{examples}</span>
                </Link>
              ))}
            </div>
          </div>
        </section>

        <section id="how-it-works" className="scroll-mt-24">
          <div className="mx-auto max-w-7xl px-5 py-16 sm:px-8 sm:py-20">
            <div className="mx-auto max-w-2xl text-center">
              <p className="text-sm font-bold uppercase tracking-[0.16em] text-violet-600">Simple by design</p>
              <h2 className="mt-3 text-3xl font-black tracking-tight text-slate-950 sm:text-4xl">Three steps to your next skill</h2>
              <p className="mt-4 leading-7 text-slate-600">No complicated process. Just people sharing what they know.</p>
            </div>

            <div className="mt-12 grid gap-5 md:grid-cols-3">
              {steps.map(({ number, title, description, Icon }) => (
                <article key={number} className="relative rounded-3xl border border-slate-200/80 bg-white p-6 sm:p-7">
                  <div className="flex items-center justify-between">
                    <span className="grid size-12 place-items-center rounded-2xl bg-violet-100 text-violet-700">
                      <Icon size={22} aria-hidden="true" />
                    </span>
                    <span className="text-sm font-black tracking-widest text-slate-300">{number}</span>
                  </div>
                  <h3 className="mt-6 text-xl font-extrabold text-slate-900">{title}</h3>
                  <p className="mt-2 leading-7 text-slate-600">{description}</p>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section className="px-5 pb-16 sm:px-8 sm:pb-20">
          <div className="relative mx-auto max-w-7xl overflow-hidden rounded-[2rem] bg-slate-950 px-6 py-12 text-center sm:px-12 sm:py-16">
            <div className="pointer-events-none absolute -right-10 -top-32 size-80 rounded-full bg-violet-600/30 blur-3xl" />
            <div className="pointer-events-none absolute -bottom-40 -left-20 size-96 rounded-full bg-indigo-500/20 blur-3xl" />
            <div className="relative mx-auto max-w-2xl">
              <p className="text-sm font-bold uppercase tracking-[0.16em] text-violet-300">Your skills have value</p>
              <h2 className="mt-3 text-3xl font-black tracking-tight text-white sm:text-4xl">Ready to learn from each other?</h2>
              <p className="mx-auto mt-4 max-w-xl leading-7 text-slate-300">Create your profile, share what you know, and find people who want to grow together.</p>
              <Link
                to={startPath}
                className="mt-7 inline-flex items-center gap-2 rounded-xl bg-white px-6 py-3.5 font-bold text-slate-950 transition hover:-translate-y-0.5 hover:bg-violet-100"
              >
                {isAuthenticated ? "Find a skill match" : "Get started for free"}
                <ArrowRight size={18} aria-hidden="true" />
              </Link>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-slate-200/70 bg-white/70">
        <div className="mx-auto flex max-w-7xl flex-col gap-4 px-5 py-6 text-sm text-slate-500 sm:flex-row sm:items-center sm:justify-between sm:px-8">
          <Link to="/" className="font-extrabold tracking-tight text-slate-800">Skill<span className="text-violet-600">Swap</span></Link>
          <p>Share what you know. Learn what you love.</p>
          <div className="flex gap-5 font-semibold">
            <Link to="/login" className="transition hover:text-violet-700">Sign in</Link>
            <Link to="/register" className="transition hover:text-violet-700">Join the community</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}

export default Home;
