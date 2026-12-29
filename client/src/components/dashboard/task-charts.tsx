"use client";

import { memo, useMemo, useState } from "react";
import { STATUS_META, type DashboardTask, type TaskStatus } from "./task-data";

interface TaskChartsProps {
  tasks: DashboardTask[];
}

const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"] as const;
const STATUS_ORDER: TaskStatus[] = ["completed", "review", "active", "pending"];

export const TaskCharts = memo(function TaskCharts({ tasks }: TaskChartsProps) {
  const [hoveredDay, setHoveredDay] = useState<string | null>(null);

  const weekly = useMemo(() => {
    const map = Object.fromEntries(
      DAYS.map((d) => [d, { day: d, completed: 0, total: 0 }]),
    ) as Record<string, { day: string; completed: number; total: number }>;

    for (const task of tasks) {
      const dt = new Date(task.due_date);
      if (Number.isNaN(dt.getTime())) continue;
      // JS getDay(): 0 = Sun, 1 = Mon ... 6 = Sat
      const idx = (dt.getDay() + 6) % 7;
      const bucket = map[DAYS[idx]];
      bucket.total += 1;
      if (task.status === "completed") bucket.completed += 1;
    }

    const list = DAYS.map((d) => map[d]);
    const maxCount = Math.max(...list.map((d) => d.total), 1);
    return { list, maxCount };
  }, [tasks]);

  const breakdown = useMemo(() => {
    const total = tasks.length || 1;
    const counts: Record<TaskStatus, number> = {
      completed: 0,
      review: 0,
      active: 0,
      pending: 0,
    };
    for (const t of tasks) counts[t.status] += 1;

    const circumference = 2 * Math.PI * 44;
    let offset = 0;
    const rings = STATUS_ORDER.map((key) => {
      const count = counts[key];
      const meta = STATUS_META[key];
      const length = (count / total) * circumference;
      const item = { key, label: meta.label, color: meta.color, dot: meta.dot, count, length, offset };
      offset += length;
      return item;
    });

    return {
      total: tasks.length,
      completionPct: tasks.length ? Math.round((counts.completed / tasks.length) * 100) : 0,
      circumference,
      rings,
    };
  }, [tasks]);

  const activeDay = useMemo(
    () => weekly.list.find((d) => d.day === hoveredDay) ?? weekly.list[0],
    [weekly.list, hoveredDay],
  );

  return (
    <section aria-label="Task analytics charts" className="grid grid-cols-1 gap-4 lg:grid-cols-3">
      {/* Due-Day Workload Chart */}
      <div className="rounded-2xl border border-zinc-200/80 bg-white p-5 shadow-xs dark:border-zinc-800/80 dark:bg-zinc-900/80 lg:col-span-2">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-sm font-semibold text-zinc-900 dark:text-zinc-50">
              Schedule by Due Day
            </h2>
            <p className="text-xs text-zinc-500 dark:text-zinc-400">
              {activeDay.day}: {activeDay.completed} completed · {activeDay.total} total due
            </p>
          </div>
          <div className="flex items-center gap-4 text-xs text-zinc-500 dark:text-zinc-400">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-sm bg-indigo-500" />
              Completed
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-sm bg-zinc-200 dark:bg-zinc-700" />
              Scheduled
            </span>
          </div>
        </div>

        <div className="mt-6 grid h-48 grid-cols-7 items-end gap-2 sm:gap-4">
          {weekly.list.map((item) => {
            const completedH = item.completed > 0 ? Math.round((item.completed / weekly.maxCount) * 100) : 6;
            const totalH = item.total > 0 ? Math.round((item.total / weekly.maxCount) * 100) : 6;
            const isHovered = hoveredDay === item.day;

            return (
              <div
                key={item.day}
                onMouseEnter={() => setHoveredDay(item.day)}
                onMouseLeave={() => setHoveredDay(null)}
                className="flex h-full cursor-pointer flex-col items-center justify-end gap-2"
              >
                <div className="flex h-full w-full max-w-[44px] items-end justify-center gap-1.5">
                  <div
                    style={{ height: `${completedH}%` }}
                    title={`${item.day} completed: ${item.completed}`}
                    className={`w-full rounded-t-md transition-all duration-200 ${
                      item.completed === 0
                        ? "bg-indigo-500/20"
                        : isHovered
                          ? "bg-indigo-600 dark:bg-indigo-400"
                          : "bg-indigo-500/90 dark:bg-indigo-500"
                    }`}
                  />
                  <div
                    style={{ height: `${totalH}%` }}
                    title={`${item.day} total: ${item.total}`}
                    className={`w-full rounded-t-md transition-all duration-200 ${
                      item.total === 0
                        ? "bg-zinc-100 dark:bg-zinc-800/50"
                        : isHovered
                          ? "bg-zinc-300 dark:bg-zinc-600"
                          : "bg-zinc-200 dark:bg-zinc-800"
                    }`}
                  />
                </div>
                <span
                  className={`text-[11px] font-medium transition-colors ${
                    isHovered
                      ? "text-zinc-900 dark:text-zinc-100"
                      : "text-zinc-400 dark:text-zinc-500"
                  }`}
                >
                  {item.day}
                </span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Status Breakdown Donut */}
      <div className="flex flex-col justify-between rounded-2xl border border-zinc-200/80 bg-white p-5 shadow-xs dark:border-zinc-800/80 dark:bg-zinc-900/80">
        <div>
          <h2 className="text-sm font-semibold text-zinc-900 dark:text-zinc-50">
            Status Breakdown
          </h2>
          <p className="text-xs text-zinc-500 dark:text-zinc-400">
            Live distribution across {breakdown.total} tasks
          </p>
        </div>

        <div className="my-5 flex items-center justify-center">
          <div className="relative h-32 w-32">
            <svg viewBox="0 0 112 112" className="h-full w-full -rotate-90">
              <circle
                cx="56"
                cy="56"
                r="44"
                fill="none"
                stroke="currentColor"
                strokeWidth="12"
                className="text-zinc-100 dark:text-zinc-800"
              />
              {breakdown.rings.map(
                (ring) =>
                  ring.count > 0 && (
                    <circle
                      key={ring.key}
                      cx="56"
                      cy="56"
                      r="44"
                      fill="none"
                      stroke={ring.color}
                      strokeWidth="12"
                      strokeLinecap="butt"
                      strokeDasharray={`${ring.length} ${breakdown.circumference}`}
                      strokeDashoffset={-ring.offset}
                      className="transition-all duration-300"
                    />
                  ),
              )}
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <span className="text-xl font-semibold tracking-tight text-zinc-900 dark:text-zinc-50">
                {breakdown.completionPct}%
              </span>
              <span className="text-[11px] text-zinc-400 dark:text-zinc-500">Done</span>
            </div>
          </div>
        </div>

        <div className="space-y-2">
          {breakdown.rings.map((ring) => (
            <div key={ring.key} className="flex items-center justify-between text-xs">
              <span className="flex items-center gap-2 text-zinc-600 dark:text-zinc-300">
                <span className={`h-2 w-2 rounded-full ${ring.dot}`} />
                {ring.label}
              </span>
              <span className="font-semibold text-zinc-900 dark:text-zinc-100">
                {ring.count}
              </span>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
});

export default TaskCharts;
