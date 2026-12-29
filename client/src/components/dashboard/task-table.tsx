"use client";

import { memo, useMemo, useState } from "react";
import type { AuthUser, TaskPriority } from "@/src/lib/api";
import { STATUS_META, type DashboardTask, type TaskStatus } from "./task-data";

interface TaskTableProps {
  tasks: DashboardTask[];
  usersById: Record<number, AuthUser>;
  onStatusChange: (taskId: number, status: TaskStatus) => void;
  onDeleteTask: (taskId: number) => void;
  onSelectTask?: (task: DashboardTask) => void;
}

const STATUS_TABS: { value: "all" | TaskStatus; label: string }[] = [
  { value: "all", label: "All" },
  { value: "pending", label: "Pending" },
  { value: "active", label: "Active" },
  { value: "review", label: "Review" },
  { value: "completed", label: "Completed" },
];

const PRIORITY_BADGE: Record<TaskPriority, string> = {
  low: "bg-zinc-100 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300",
  medium: "bg-amber-50 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300",
  high: "bg-orange-50 text-orange-700 dark:bg-orange-500/15 dark:text-orange-300",
  critical: "bg-rose-50 text-rose-700 dark:bg-rose-500/15 dark:text-rose-300",
};

function getInitials(name: string): string {
  return name
    .split(" ")
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
}

function formatDueDate(iso: string): string {
  const dt = new Date(iso);
  if (Number.isNaN(dt.getTime())) return iso;
  return dt.toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" });
}

export const TaskTable = memo(function TaskTable({
  tasks,
  usersById,
  onStatusChange,
  onDeleteTask,
  onSelectTask,
}: TaskTableProps) {
  const [statusFilter, setStatusFilter] = useState<"all" | TaskStatus>("all");
  const [search, setSearch] = useState("");

  const filteredTasks = useMemo(() => {
    const q = search.trim().toLowerCase();
    return tasks.filter((task) => {
      if (statusFilter !== "all" && task.status !== statusFilter) return false;
      if (!q) return true;
      const assigneeName = usersById[task.assigned_to]?.name ?? "";
      return (
        task.title.toLowerCase().includes(q) ||
        task.description.toLowerCase().includes(q) ||
        task.category.toLowerCase().includes(q) ||
        assigneeName.toLowerCase().includes(q)
      );
    });
  }, [tasks, usersById, statusFilter, search]);

  return (
    <section
      aria-label="Tasks table"
      className="overflow-hidden rounded-2xl border border-zinc-200/80 bg-white shadow-xs dark:border-zinc-800/80 dark:bg-zinc-900/80"
    >
      <div className="flex flex-col gap-3 border-b border-zinc-200/70 p-4 dark:border-zinc-800/80 sm:flex-row sm:items-center sm:justify-between sm:px-5">
        <div className="flex flex-wrap items-center gap-1 rounded-xl bg-zinc-100/80 p-1 dark:bg-zinc-950/70">
          {STATUS_TABS.map((tab) => {
            const active = statusFilter === tab.value;
            return (
              <button
                key={tab.value}
                type="button"
                onClick={() => setStatusFilter(tab.value)}
                className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-all ${
                  active
                    ? "bg-white text-zinc-900 shadow-xs dark:bg-zinc-800 dark:text-zinc-50"
                    : "text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-200"
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Filter tasks, category, or assignee..."
          aria-label="Filter tasks"
          className="h-8 w-full rounded-xl border border-zinc-200/80 bg-zinc-50/70 px-3 text-xs text-zinc-900 placeholder:text-zinc-400 focus:border-indigo-500 focus:bg-white focus:outline-none dark:border-zinc-800 dark:bg-zinc-950/60 dark:text-zinc-100 sm:w-64"
        />
      </div>

      <div className="overflow-x-auto">
        <table className="w-full min-w-[780px] border-collapse text-left">
          <thead>
            <tr className="border-b border-zinc-100 text-[11px] font-medium uppercase tracking-wider text-zinc-400 dark:border-zinc-800/80 dark:text-zinc-500">
              <th className="px-5 py-3">Task & Criteria</th>
              <th className="px-4 py-3">Module / Est.</th>
              <th className="px-4 py-3">Priority</th>
              <th className="px-4 py-3">Assignee</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3">Due Date</th>
              <th className="px-5 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-100 text-sm dark:divide-zinc-800/70">
            {filteredTasks.length === 0 ? (
              <tr>
                <td colSpan={7} className="px-5 py-10 text-center text-xs text-zinc-400">
                  {tasks.length === 0
                    ? "No tasks yet. Click 'Add Task' or use the AI Assistant to create tasks."
                    : "No matching tasks found."}
                </td>
              </tr>
            ) : (
              filteredTasks.map((task) => {
                const statusMeta = STATUS_META[task.status];
                const assignee = usersById[task.assigned_to]?.name ?? `User #${task.assigned_to}`;
                const assigner = usersById[task.assigned_by]?.name ?? `User #${task.assigned_by}`;
                const priorityStyle =
                  PRIORITY_BADGE[task.priority] ?? PRIORITY_BADGE.medium;

                return (
                  <tr
                    key={task.id}
                    onClick={() => onSelectTask?.(task)}
                    className={`transition-colors hover:bg-zinc-50/80 dark:hover:bg-zinc-800/40 ${
                      onSelectTask ? "cursor-pointer" : ""
                    }`}
                  >
                    <td className="max-w-xs px-5 py-3.5">
                      <p className="font-medium text-zinc-900 dark:text-zinc-100">{task.title}</p>
                      <p className="line-clamp-1 text-xs text-zinc-400 dark:text-zinc-500">
                        {task.description}
                      </p>
                      {task.acceptance_criteria && (
                        <p className="mt-0.5 line-clamp-1 text-[11px] text-indigo-600/80 dark:text-indigo-400/80">
                          DoD: {task.acceptance_criteria}
                        </p>
                      )}
                    </td>
                    <td className="px-4 py-3.5">
                      <div className="flex flex-col items-start gap-1">
                        <span className="rounded-md bg-zinc-100 px-2 py-0.5 text-[11px] font-medium text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300">
                          {task.category || "General"}
                        </span>
                        <span className="text-[11px] text-zinc-400">
                          ~{task.estimated_hours ?? 4}h
                        </span>
                      </div>
                    </td>
                    <td className="px-4 py-3.5">
                      <span
                        className={`inline-flex rounded-md px-2 py-0.5 text-[11px] font-semibold capitalize ${priorityStyle}`}
                      >
                        {task.priority || "medium"}
                      </span>
                    </td>
                    <td className="px-4 py-3.5">
                      <div className="flex items-center gap-2">
                        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-indigo-50 text-[11px] font-semibold text-indigo-600 dark:bg-indigo-500/15 dark:text-indigo-300">
                          {getInitials(assignee)}
                        </span>
                        <div className="min-w-0">
                          <p className="truncate text-xs font-medium text-zinc-800 dark:text-zinc-200">
                            {assignee}
                          </p>
                          <p className="truncate text-[11px] text-zinc-400">by {assigner}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3.5" onClick={(e) => e.stopPropagation()}>
                      <button
                        type="button"
                        onClick={() => onStatusChange(task.id, statusMeta.next)}
                        title={`Click to move to ${STATUS_META[statusMeta.next].label}`}
                        className={`inline-flex items-center rounded-full px-2.5 py-1 text-[11px] font-semibold ring-1 ring-inset transition-transform active:scale-95 ${statusMeta.pill}`}
                      >
                        {statusMeta.label}
                      </button>
                    </td>
                    <td className="px-4 py-3.5 font-mono text-xs text-zinc-500 dark:text-zinc-400">
                      {formatDueDate(task.due_date)}
                    </td>
                    <td className="px-5 py-3.5 text-right" onClick={(e) => e.stopPropagation()}>
                      <button
                        type="button"
                        onClick={() => onDeleteTask(task.id)}
                        aria-label={`Delete ${task.title}`}
                        className="rounded-lg px-2 py-1 text-xs font-medium text-zinc-400 transition-colors hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-500/10 dark:hover:text-rose-400"
                      >
                        Delete
                      </button>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
});

export default TaskTable;
