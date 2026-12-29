"use client";

import { Suspense, useMemo, useState } from "react";
import { STATUS_META } from "@/src/components/dashboard/task-data";
import { TaskDetailDrawer } from "@/src/components/dashboard/task-detail-drawer";
import {
  WorkspaceAuthPrompt,
  WorkspaceErrorBanner,
  WorkspaceSkeleton,
} from "@/src/components/dashboard/workspace-state";
import type { ApiTask } from "@/src/lib/api";
import { useWorkspaceData } from "@/src/lib/use-workspace-data";

const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

function CalendarContent() {
  const {
    tasks,
    users,
    usersById,
    loading,
    authRequired,
    error,
    reload,
    handleStatusChange,
    handleUpdateTask,
    handleDeleteTask,
  } = useWorkspaceData();

  const [cursor, setCursor] = useState(() => {
    const now = new Date();
    return { year: now.getFullYear(), month: now.getMonth() };
  });
  const [selectedTaskId, setSelectedTaskId] = useState<number | null>(null);

  const tasksByDate = useMemo(() => {
    const map: Record<string, ApiTask[]> = {};
    for (const task of tasks) {
      const key = task.due_date.slice(0, 10);
      if (!map[key]) map[key] = [];
      map[key].push(task);
    }
    return map;
  }, [tasks]);

  const calendarCells = useMemo(() => {
    const firstDay = new Date(cursor.year, cursor.month, 1);
    const daysInMonth = new Date(cursor.year, cursor.month + 1, 0).getDate();
    const startOffset = (firstDay.getDay() + 6) % 7; // Monday-first
    const cells: { dateKey: string | null; dayNum: number | null }[] = [];

    for (let i = 0; i < startOffset; i++) {
      cells.push({ dateKey: null, dayNum: null });
    }
    for (let day = 1; day <= daysInMonth; day++) {
      const mm = String(cursor.month + 1).padStart(2, "0");
      const dd = String(day).padStart(2, "0");
      cells.push({ dateKey: `${cursor.year}-${mm}-${dd}`, dayNum: day });
    }
    return cells;
  }, [cursor]);

  const monthLabel = new Date(cursor.year, cursor.month, 1).toLocaleDateString(undefined, {
    month: "long",
    year: "numeric",
  });

  const shiftMonth = (delta: number) => {
    setCursor((prev) => {
      const d = new Date(prev.year, prev.month + delta, 1);
      return { year: d.getFullYear(), month: d.getMonth() };
    });
  };

  const selectedTask = tasks.find((t) => t.id === selectedTaskId) ?? null;

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-xl font-semibold tracking-tight text-zinc-900 dark:text-zinc-50">
            Schedule Calendar
          </h2>
          <p className="text-sm text-zinc-500 dark:text-zinc-400">
            Visualize upcoming due dates and click any task to update details.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => shiftMonth(-1)}
            className="h-9 rounded-xl border border-zinc-200 bg-white px-3 text-xs font-medium text-zinc-700 hover:bg-zinc-50 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-200"
          >
            ← Prev
          </button>
          <span className="min-w-[140px] text-center text-sm font-semibold text-zinc-900 dark:text-zinc-50">
            {monthLabel}
          </span>
          <button
            type="button"
            onClick={() => shiftMonth(1)}
            className="h-9 rounded-xl border border-zinc-200 bg-white px-3 text-xs font-medium text-zinc-700 hover:bg-zinc-50 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-200"
          >
            Next →
          </button>
        </div>
      </div>

      {authRequired ? (
        <WorkspaceAuthPrompt />
      ) : loading ? (
        <WorkspaceSkeleton />
      ) : (
        <>
          {error && <WorkspaceErrorBanner error={error} onRetry={reload} />}

          <div className="overflow-hidden rounded-2xl border border-zinc-200/80 bg-white shadow-xs dark:border-zinc-800/80 dark:bg-zinc-900/80">
            <div className="grid grid-cols-7 border-b border-zinc-200/70 bg-zinc-50/70 dark:border-zinc-800 dark:bg-zinc-950/50">
              {WEEKDAYS.map((day) => (
                <div
                  key={day}
                  className="px-3 py-2.5 text-center text-[11px] font-semibold uppercase tracking-wider text-zinc-400"
                >
                  {day}
                </div>
              ))}
            </div>

            <div className="grid grid-cols-7 divide-x divide-y divide-zinc-100 dark:divide-zinc-800/80">
              {calendarCells.map((cell, idx) => {
                const dayTasks = cell.dateKey ? tasksByDate[cell.dateKey] ?? [] : [];
                return (
                  <div
                    key={idx}
                    className={`min-h-[115px] p-2 ${
                      cell.dayNum ? "bg-white dark:bg-zinc-900/60" : "bg-zinc-50/50 dark:bg-zinc-950/40"
                    }`}
                  >
                    {cell.dayNum && (
                      <>
                        <p className="mb-1.5 text-xs font-semibold text-zinc-500 dark:text-zinc-400">
                          {cell.dayNum}
                        </p>
                        <div className="space-y-1">
                          {dayTasks.slice(0, 3).map((task) => {
                            const meta = STATUS_META[task.status];
                            return (
                              <button
                                key={task.id}
                                type="button"
                                onClick={() => setSelectedTaskId(task.id)}
                                className={`block w-full truncate rounded-md px-1.5 py-1 text-left text-[11px] font-medium ring-1 ring-inset ${meta.pill}`}
                              >
                                {task.title}
                              </button>
                            );
                          })}
                          {dayTasks.length > 3 && (
                            <p className="text-[10px] font-medium text-zinc-400">
                              +{dayTasks.length - 3} more
                            </p>
                          )}
                        </div>
                      </>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </>
      )}

      <TaskDetailDrawer
        task={selectedTask}
        users={users}
        usersById={usersById}
        onClose={() => setSelectedTaskId(null)}
        onUpdate={handleUpdateTask}
        onStatusChange={handleStatusChange}
        onDelete={handleDeleteTask}
      />
    </div>
  );
}

export default function CalendarPage() {
  return (
    <Suspense fallback={<WorkspaceSkeleton />}>
      <CalendarContent />
    </Suspense>
  );
}
