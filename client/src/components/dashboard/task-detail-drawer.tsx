"use client";

import { useEffect, useState, type FormEvent } from "react";
import type { ApiTask, AuthUser, TaskPriority, TaskStatus, UpdateTaskPayload } from "@/src/lib/api";
import { STATUS_META } from "./task-data";

interface TaskDetailDrawerProps {
  task: ApiTask | null;
  users: AuthUser[];
  usersById: Record<number, AuthUser>;
  onClose: () => void;
  onUpdate: (taskId: number, payload: UpdateTaskPayload) => Promise<ApiTask>;
  onStatusChange: (taskId: number, status: TaskStatus) => Promise<void>;
  onDelete: (taskId: number) => Promise<void>;
}

const CATEGORIES = ["Frontend", "Backend", "Database", "Security", "Testing", "DevOps", "General"];
const STATUSES: TaskStatus[] = ["pending", "active", "review", "completed"];

export function TaskDetailDrawer({
  task,
  users,
  usersById,
  onClose,
  onUpdate,
  onStatusChange,
  onDelete,
}: TaskDetailDrawerProps) {
  if (!task) return null;
  return (
    <TaskDetailDrawerInner
      key={task.id}
      task={task}
      users={users}
      usersById={usersById}
      onClose={onClose}
      onUpdate={onUpdate}
      onStatusChange={onStatusChange}
      onDelete={onDelete}
    />
  );
}

function TaskDetailDrawerInner({
  task,
  users,
  usersById,
  onClose,
  onUpdate,
  onStatusChange,
  onDelete,
}: Omit<TaskDetailDrawerProps, "task"> & { task: ApiTask }) {
  const [title, setTitle] = useState(task.title);
  const [description, setDescription] = useState(task.description);
  const [category, setCategory] = useState(task.category || "General");
  const [priority, setPriority] = useState<TaskPriority>(task.priority || "medium");
  const [estimatedHours, setEstimatedHours] = useState(String(task.estimated_hours ?? 4));
  const [acceptanceCriteria, setAcceptanceCriteria] = useState(task.acceptance_criteria ?? "");
  const [assignedTo, setAssignedTo] = useState(task.assigned_to);
  const [dueDate, setDueDate] = useState(task.due_date.slice(0, 10));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [savedBanner, setSavedBanner] = useState(false);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    if (title.trim().length < 3) {
      setError("Title must be at least 3 characters.");
      return;
    }
    setError(null);
    setSaving(true);
    setSavedBanner(false);
    try {
      await onUpdate(task.id, {
        title: title.trim(),
        description: description.trim(),
        category,
        priority,
        estimated_hours: Math.max(1, Math.min(200, Number(estimatedHours) || 4)),
        acceptance_criteria: acceptanceCriteria.trim() || null,
        assigned_to: assignedTo,
        due_date: new Date(`${dueDate}T12:00:00Z`).toISOString(),
      });
      setSavedBanner(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save changes.");
    } finally {
      setSaving(false);
    }
  };

  const assignerName = usersById[task.assigned_by]?.name ?? `User #${task.assigned_by}`;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Task #${task.id} details`}
      className="fixed inset-0 z-50 flex justify-end bg-zinc-950/50 backdrop-blur-[2px]"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="flex h-full w-full max-w-lg flex-col border-l border-zinc-200 bg-white shadow-2xl dark:border-zinc-800 dark:bg-zinc-900">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-zinc-100 px-6 py-4 dark:border-zinc-800/80">
          <div>
            <span className="font-mono text-[11px] font-semibold text-indigo-600 dark:text-indigo-400">
              TASK #{task.id}
            </span>
            <p className="text-xs text-zinc-400">Created by {assignerName}</p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={async () => {
                await onDelete(task.id);
                onClose();
              }}
              className="rounded-lg px-2.5 py-1.5 text-xs font-medium text-rose-600 hover:bg-rose-50 dark:text-rose-400 dark:hover:bg-rose-500/10"
            >
              Delete
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close drawer"
              className="rounded-lg p-1.5 text-zinc-400 hover:bg-zinc-100 hover:text-zinc-700 dark:hover:bg-zinc-800 dark:hover:text-zinc-200"
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.75} className="h-4 w-4">
                <path strokeLinecap="round" strokeLinejoin="round" d="M18 6 6 18M6 6l12 12" />
              </svg>
            </button>
          </div>
        </div>

        {/* Status Bar */}
        <div className="border-b border-zinc-100 px-6 py-3 dark:border-zinc-800/80">
          <p className="mb-1.5 text-[11px] font-medium uppercase tracking-wider text-zinc-400">
            Workflow Status
          </p>
          <div className="grid grid-cols-4 gap-1.5">
            {STATUSES.map((s) => {
              const meta = STATUS_META[s];
              const active = task.status === s;
              return (
                <button
                  key={s}
                  type="button"
                  onClick={() => void onStatusChange(task.id, s)}
                  className={`rounded-lg py-1.5 text-xs font-semibold transition-all ${
                    active
                      ? `${meta.pill} ring-1 ring-inset`
                      : "bg-zinc-100 text-zinc-500 hover:text-zinc-900 dark:bg-zinc-800 dark:text-zinc-400 dark:hover:text-zinc-200"
                  }`}
                >
                  {meta.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Editable Body */}
        <form onSubmit={handleSave} className="flex-1 space-y-4 overflow-y-auto p-6">
          {error && (
            <p className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-300">
              {error}
            </p>
          )}
          {savedBanner && (
            <p className="rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-medium text-emerald-700 dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-300">
              Changes saved to database.
            </p>
          )}

          <div>
            <label className="mb-1 block text-xs font-medium text-zinc-700 dark:text-zinc-300">
              Title
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="h-10 w-full rounded-xl border border-zinc-200 bg-zinc-50/70 px-3 text-sm text-zinc-900 focus:border-indigo-500 focus:bg-white focus:outline-none dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-100"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-zinc-700 dark:text-zinc-300">
              Description
            </label>
            <textarea
              rows={4}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full resize-none rounded-xl border border-zinc-200 bg-zinc-50/70 p-3 text-sm text-zinc-900 focus:border-indigo-500 focus:bg-white focus:outline-none dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-100"
            />
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="mb-1 block text-xs font-medium text-zinc-700 dark:text-zinc-300">
                Module
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="h-9 w-full rounded-xl border border-zinc-200 bg-zinc-50/70 px-2.5 text-xs text-zinc-900 focus:border-indigo-500 focus:outline-none dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-100"
              >
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-zinc-700 dark:text-zinc-300">
                Priority
              </label>
              <select
                value={priority}
                onChange={(e) => setPriority(e.target.value as TaskPriority)}
                className="h-9 w-full rounded-xl border border-zinc-200 bg-zinc-50/70 px-2.5 text-xs capitalize text-zinc-900 focus:border-indigo-500 focus:outline-none dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-100"
              >
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
                <option value="critical">Critical</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-zinc-700 dark:text-zinc-300">
                Est. Hours
              </label>
              <input
                type="number"
                min={1}
                max={200}
                value={estimatedHours}
                onChange={(e) => setEstimatedHours(e.target.value)}
                className="h-9 w-full rounded-xl border border-zinc-200 bg-zinc-50/70 px-2.5 text-xs text-zinc-900 focus:border-indigo-500 focus:outline-none dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-100"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-zinc-700 dark:text-zinc-300">
              Acceptance Criteria
            </label>
            <textarea
              rows={2}
              value={acceptanceCriteria}
              onChange={(e) => setAcceptanceCriteria(e.target.value)}
              placeholder="Definition of done..."
              className="w-full resize-none rounded-xl border border-zinc-200 bg-zinc-50/70 p-3 text-xs text-zinc-900 focus:border-indigo-500 focus:bg-white focus:outline-none dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-100"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs font-medium text-zinc-700 dark:text-zinc-300">
                Assignee
              </label>
              <select
                value={assignedTo}
                onChange={(e) => setAssignedTo(Number(e.target.value))}
                className="h-9 w-full rounded-xl border border-zinc-200 bg-zinc-50/70 px-2.5 text-xs text-zinc-900 focus:border-indigo-500 focus:outline-none dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-100"
              >
                {users.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.name} ({u.role})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-zinc-700 dark:text-zinc-300">
                Due Date
              </label>
              <input
                type="date"
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
                className="h-9 w-full rounded-xl border border-zinc-200 bg-zinc-50/70 px-2.5 text-xs text-zinc-900 focus:border-indigo-500 focus:outline-none dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-100"
              />
            </div>
          </div>

          <div className="flex justify-end gap-2.5 border-t border-zinc-100 pt-4 dark:border-zinc-800/80">
            <button
              type="button"
              onClick={onClose}
              className="h-9 rounded-xl border border-zinc-200 px-4 text-xs font-medium text-zinc-600 hover:bg-zinc-100 dark:border-zinc-800 dark:text-zinc-300 dark:hover:bg-zinc-800"
            >
              Close
            </button>
            <button
              type="submit"
              disabled={saving}
              className="h-9 rounded-xl bg-indigo-600 px-4 text-xs font-semibold text-white shadow-sm hover:bg-indigo-500 disabled:opacity-60"
            >
              {saving ? "Saving..." : "Save Changes"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
