import Link from "next/link";

const FEATURES = [
  {
    title: "AI PDF-to-Tasks",
    desc: "Drop any project specification PDF and extract structured tasks with module, priority, estimated hours, and acceptance criteria.",
    badge: "Ollama · llama3.2",
  },
  {
    title: "Team Delegation",
    desc: "Assign each generated or manual task to any teammate, track direct reports, and balance workload across roles.",
    badge: "Role-Based",
  },
  {
    title: "Live Kanban & Analytics",
    desc: "Move tasks across Pending, Active, Review, and Completed with real-time velocity charts and schedule calendars.",
    badge: "Real-Time",
  },
];

export default function LandingPage() {
  return (
    <div className="relative flex min-h-screen flex-col bg-zinc-50 text-zinc-900 dark:bg-zinc-950 dark:text-zinc-100">
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-x-0 top-0 h-96 bg-gradient-to-b from-indigo-500/12 via-violet-500/5 to-transparent blur-3xl dark:from-indigo-500/20"
      />

      {/* Top Nav */}
      <header className="relative z-10 mx-auto flex h-16 w-full max-w-6xl items-center justify-between px-4 sm:px-6">
        <Link href="/" className="flex items-center gap-2.5">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 to-violet-600 text-xs font-bold text-white shadow-sm shadow-indigo-500/25">
            TF
          </span>
          <span className="text-base font-semibold tracking-tight">TaskFlow</span>
        </Link>

        <nav className="flex items-center gap-2.5">
          <Link
            href="/auth/login"
            className="inline-flex h-9 items-center rounded-xl px-3.5 text-xs font-semibold text-zinc-600 transition-colors hover:bg-zinc-200/60 hover:text-zinc-900 dark:text-zinc-300 dark:hover:bg-zinc-800 dark:hover:text-zinc-50"
          >
            Sign in
          </Link>
          <Link
            href="/dashboard"
            className="inline-flex h-9 items-center rounded-xl bg-indigo-600 px-4 text-xs font-semibold text-white shadow-sm shadow-indigo-600/20 transition-all hover:bg-indigo-500"
          >
            Open Workspace
          </Link>
        </nav>
      </header>

      {/* Hero */}
      <main className="relative z-10 mx-auto flex w-full max-w-6xl flex-1 flex-col justify-center px-4 py-14 sm:px-6 lg:py-20">
        <div className="mx-auto max-w-3xl text-center">
          <span className="inline-flex items-center gap-2 rounded-full border border-indigo-200/80 bg-indigo-50/80 px-3 py-1 text-xs font-semibold text-indigo-700 dark:border-indigo-500/30 dark:bg-indigo-500/15 dark:text-indigo-300">
            <span className="h-1.5 w-1.5 rounded-full bg-indigo-500" />
            AI-Powered Task & Team Workspace
          </span>

          <h1 className="mt-5 text-4xl font-semibold tracking-tight text-zinc-900 dark:text-zinc-50 sm:text-5xl">
            Turn project specs into{" "}
            <span className="bg-gradient-to-r from-indigo-500 to-violet-500 bg-clip-text text-transparent">
              delegated team tasks
            </span>{" "}
            in seconds.
          </h1>

          <p className="mx-auto mt-4 max-w-xl text-base leading-relaxed text-zinc-600 dark:text-zinc-400">
            TaskFlow combines a FastAPI + PostgreSQL backend, local Ollama AI PDF
            extraction, and a fast Next.js workspace with Kanban boards, calendars,
            and team delegation.
          </p>

          <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
            <Link
              href="/auth/register"
              className="inline-flex h-11 items-center rounded-xl bg-indigo-600 px-6 text-sm font-semibold text-white shadow-sm shadow-indigo-600/25 transition-all hover:bg-indigo-500"
            >
              Get Started Free
            </Link>
            <Link
              href="/dashboard/ai"
              className="inline-flex h-11 items-center rounded-xl border border-zinc-200 bg-white px-6 text-sm font-semibold text-zinc-700 shadow-xs transition-colors hover:bg-zinc-50 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-200 dark:hover:bg-zinc-800"
            >
              Try AI PDF Assistant
            </Link>
          </div>
        </div>

        {/* Feature Grid */}
        <section className="mt-16 grid grid-cols-1 gap-4 md:grid-cols-3">
          {FEATURES.map((f) => (
            <article
              key={f.title}
              className="rounded-2xl border border-zinc-200/80 bg-white/90 p-6 shadow-xs backdrop-blur-sm dark:border-zinc-800/80 dark:bg-zinc-900/80"
            >
              <span className="inline-block rounded-full bg-indigo-50 px-2.5 py-0.5 text-[11px] font-semibold text-indigo-600 dark:bg-indigo-500/15 dark:text-indigo-300">
                {f.badge}
              </span>
              <h2 className="mt-3 text-base font-semibold text-zinc-900 dark:text-zinc-50">
                {f.title}
              </h2>
              <p className="mt-1.5 text-sm leading-relaxed text-zinc-500 dark:text-zinc-400">
                {f.desc}
              </p>
            </article>
          ))}
        </section>
      </main>
    </div>
  );
}
