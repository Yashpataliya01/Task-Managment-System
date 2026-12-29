"use client";

import { memo, useMemo } from "react";
import type { DashboardTask } from "./task-data";

interface StatsCardsProps {
  tasks: DashboardTask[];
}

const ICONS = {
  total: "M9 5H7a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2h-2M9 5a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2M9 5h6",
  completed: "M9 12l2 2 4-4m6 2a9 9 0 1 1-18 0 9 9 0 0 1 18 0z",
  active: "M13 10V3L4 14h7v7l9-11h-7z",
  pending: "M12 8v4l3 3m6-3a9 9 0 1 1-18 0 9 9 0 0 1 18 0z",
};

export const StatsCards = memo(function StatsCards({ tasks }: StatsCardsProps) {
  const stats = useMemo(() => {
    const total = tasks.length;
    const completed = tasks.filter((t) => t.status === "completed").length;
    const active = tasks.filter((t) => t.status === "active").length;
    const review = tasks.filter((t) => t.status === "review").length;
    const pending = tasks.filter((t) => t.status === "pending").length;
    const completionRate = total > 0 ? Math.round((completed / total) * 100) : 0;

    return [
      {
        label: "Total Tasks",
        value: total,
        meta: `${review} awaiting review`,
        badge: "All",
        icon: ICONS.total,
        tone: "bg-indigo-50 text-indigo-600 dark:bg-indigo-500/15 dark:text-indigo-400",
        badgeTone: "bg-zinc-100 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300",
      },
      {
        label: "Completed Tasks",
        value: completed,
        meta: `${completionRate}% completion rate`,
        badge: `${completionRate}%`,
        icon: ICONS.completed,
        tone: "bg-emerald-50 text-emerald-600 dark:bg-emerald-500/15 dark:text-emerald-400",
        badgeTone: "bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300",
      },
      {
        label: "Active & Review",
        value: active + review,
        meta: `${active} active · ${review} in review`,
        badge: "Live",
        icon: ICONS.active,
        tone: "bg-sky-50 text-sky-600 dark:bg-sky-500/15 dark:text-sky-400",
        badgeTone: "bg-sky-50 text-sky-700 dark:bg-sky-500/15 dark:text-sky-300",
      },
      {
        label: "Pending Tasks",
        value: pending,
        meta: "Waiting to be started",
        badge: "Queue",
        icon: ICONS.pending,
        tone: "bg-amber-50 text-amber-600 dark:bg-amber-500/15 dark:text-amber-400",
        badgeTone: "bg-amber-50 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300",
      },
    ];
  }, [tasks]);

  return (
    <section aria-label="Task summary statistics" className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
      {stats.map((card) => (
        <article
          key={card.label}
          className="group rounded-2xl border border-zinc-200/80 bg-white p-5 shadow-xs transition-all duration-150 hover:-translate-y-0.5 hover:shadow-md hover:shadow-zinc-950/[0.04] dark:border-zinc-800/80 dark:bg-zinc-900/80"
        >
          <div className="flex items-start justify-between gap-3">
            <span className={`flex h-10 w-10 items-center justify-center rounded-xl ${card.tone}`}>
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth={1.75}
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
                className="h-5 w-5"
              >
                <path d={card.icon} />
              </svg>
            </span>
            <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${card.badgeTone}`}>
              {card.badge}
            </span>
          </div>

          <div className="mt-4">
            <p className="text-xs font-medium text-zinc-500 dark:text-zinc-400">{card.label}</p>
            <p className="mt-1 text-2xl font-semibold tracking-tight text-zinc-900 dark:text-zinc-50">
              {card.value}
            </p>
            <p className="mt-1 text-xs text-zinc-400 dark:text-zinc-500">{card.meta}</p>
          </div>
        </article>
      ))}
    </section>
  );
});

export default StatsCards;
