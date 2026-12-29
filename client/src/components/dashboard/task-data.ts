import type { ApiTask, TaskStatus } from "@/src/lib/api";

export type DashboardTask = ApiTask;
export type { TaskStatus };

export const STATUS_META: Record<
  TaskStatus,
  { label: string; pill: string; next: TaskStatus; color: string; dot: string }
> = {
  pending: {
    label: "Pending",
    pill: "bg-amber-50 text-amber-700 ring-amber-200/70 dark:bg-amber-500/15 dark:text-amber-300 dark:ring-amber-500/30",
    next: "active",
    color: "#f59e0b",
    dot: "bg-amber-500",
  },
  active: {
    label: "Active",
    pill: "bg-indigo-50 text-indigo-700 ring-indigo-200/70 dark:bg-indigo-500/15 dark:text-indigo-300 dark:ring-indigo-500/30",
    next: "review",
    color: "#6366f1",
    dot: "bg-indigo-500",
  },
  review: {
    label: "Review",
    pill: "bg-violet-50 text-violet-700 ring-violet-200/70 dark:bg-violet-500/15 dark:text-violet-300 dark:ring-violet-500/30",
    next: "completed",
    color: "#8b5cf6",
    dot: "bg-violet-500",
  },
  completed: {
    label: "Completed",
    pill: "bg-emerald-50 text-emerald-700 ring-emerald-200/70 dark:bg-emerald-500/15 dark:text-emerald-300 dark:ring-emerald-500/30",
    next: "pending",
    color: "#10b981",
    dot: "bg-emerald-500",
  },
};
