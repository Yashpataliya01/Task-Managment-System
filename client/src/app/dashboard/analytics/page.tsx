"use client";

import { useMemo } from "react";
import StatsCards from "@/src/components/dashboard/stats-cards";
import TaskCharts from "@/src/components/dashboard/task-charts";
import {
  WorkspaceAuthPrompt,
  WorkspaceErrorBanner,
  WorkspaceSkeleton,
} from "@/src/components/dashboard/workspace-state";
import { useWorkspaceData } from "@/src/lib/use-workspace-data";

export default function AnalyticsPage() {
  const { tasks, users, loading, authRequired, error, reload } = useWorkspaceData();

  const analytics = useMemo(() => {
    const byCategory: Record<string, number> = {};
    const byPriority: Record<string, number> = { low: 0, medium: 0, high: 0, critical: 0 };
    let totalHours = 0;
    let completedHours = 0;

    for (const t of tasks) {
      const cat = t.category || "General";
      byCategory[cat] = (byCategory[cat] ?? 0) + 1;
      const prio = (t.priority || "medium").toLowerCase();
      byPriority[prio] = (byPriority[prio] ?? 0) + 1;
      const hrs = t.estimated_hours ?? 4;
      totalHours += hrs;
      if (t.status === "completed") completedHours += hrs;
    }

    const categories = Object.entries(byCategory).sort((a, b) => b[1] - a[1]);
    const maxCat = Math.max(...categories.map(([, c]) => c), 1);

    const teamStats = users.map((u) => {
      const owned = tasks.filter((t) => t.assigned_to === u.id);
      const done = owned.filter((t) => t.status === "completed").length;
      const hours = owned.reduce((s, t) => s + (t.estimated_hours ?? 4), 0);
      return {
        user: u,
        total: owned.length,
        done,
        hours,
        rate: owned.length ? Math.round((done / owned.length) * 100) : 0,
      };
    });

    return { categories, maxCat, byPriority, totalHours, completedHours, teamStats };
  }, [tasks, users]);

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <div>
        <h2 className="text-xl font-semibold tracking-tight text-zinc-900 dark:text-zinc-50">
          Workspace Analytics
        </h2>
        <p className="text-sm text-zinc-500 dark:text-zinc-400">
          Estimated effort ({analytics.completedHours}h / {analytics.totalHours}h completed),
          module distribution, and team delivery rates.
        </p>
      </div>

      {authRequired ? (
        <WorkspaceAuthPrompt />
      ) : loading ? (
        <WorkspaceSkeleton />
      ) : (
        <>
          {error && <WorkspaceErrorBanner error={error} onRetry={reload} />}
          <StatsCards tasks={tasks} />
          <TaskCharts tasks={tasks} />

          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            {/* Module Breakdown */}
            <section className="rounded-2xl border border-zinc-200/80 bg-white p-5 shadow-xs dark:border-zinc-800/80 dark:bg-zinc-900/80">
              <h3 className="text-sm font-semibold text-zinc-900 dark:text-zinc-50">
                Tasks by Module
              </h3>
              <div className="mt-4 space-y-3">
                {analytics.categories.length === 0 ? (
                  <p className="text-xs text-zinc-400">No tasks available yet.</p>
                ) : (
                  analytics.categories.map(([cat, count]) => (
                    <div key={cat} className="space-y-1">
                      <div className="flex justify-between text-xs">
                        <span className="font-medium text-zinc-700 dark:text-zinc-300">{cat}</span>
                        <span className="font-semibold text-zinc-900 dark:text-zinc-100">{count}</span>
                      </div>
                      <div className="h-2 w-full overflow-hidden rounded-full bg-zinc-100 dark:bg-zinc-800">
                        <div
                          style={{ width: `${Math.round((count / analytics.maxCat) * 100)}%` }}
                          className="h-full rounded-full bg-indigo-500"
                        />
                      </div>
                    </div>
                  ))
                )}
              </div>
            </section>

            {/* Team Delivery */}
            <section className="rounded-2xl border border-zinc-200/80 bg-white p-5 shadow-xs dark:border-zinc-800/80 dark:bg-zinc-900/80">
              <h3 className="text-sm font-semibold text-zinc-900 dark:text-zinc-50">
                Team Delivery Breakdown
              </h3>
              <div className="mt-4 divide-y divide-zinc-100 dark:divide-zinc-800/80">
                {analytics.teamStats.map((row) => (
                  <div key={row.user.id} className="flex items-center justify-between py-2.5 text-xs">
                    <div>
                      <p className="font-semibold text-zinc-900 dark:text-zinc-100">
                        {row.user.name}
                      </p>
                      <p className="text-[11px] capitalize text-zinc-400">
                        {row.user.role} · {row.hours}h assigned
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="font-semibold text-zinc-900 dark:text-zinc-100">
                        {row.done}/{row.total} done
                      </p>
                      <p className="text-[11px] text-emerald-600 dark:text-emerald-400">
                        {row.rate}%
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          </div>
        </>
      )}
    </div>
  );
}
