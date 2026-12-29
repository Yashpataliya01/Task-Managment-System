"use client";

import { useEffect, useId, useState, type FormEvent, type ReactNode } from "react";
import {
  createEmployeeRequest,
  createTaskRequest,
  type ApiTask,
  type AuthUser,
  type TaskPriority,
  type TaskStatus,
} from "@/src/lib/api";

const CATEGORIES = [
  "Frontend",
  "Backend",
  "Database",
  "Security",
  "Testing",
  "DevOps",
  "General",
] as const;

const PRIORITIES: { value: TaskPriority; label: string }[] = [
  { value: "low", label: "Low" },
  { value: "medium", label: "Medium" },
  { value: "high", label: "High" },
  { value: "critical", label: "Critical" },
];

const STATUSES: { value: TaskStatus; label: string }[] = [
  { value: "pending", label: "Pending" },
  { value: "active", label: "Active" },
  { value: "review", label: "Review" },
  { value: "completed", label: "Completed" },
];

const EMPLOYEE_ROLES = [
  { value: "employee", label: "Employee", hint: "Executes assigned tasks" },
  { value: "manager", label: "Manager", hint: "Assigns & reviews tasks" },
  { value: "admin", label: "Admin", hint: "Full workspace control" },
] as const;

function offsetDate(days: number): string {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return d.toISOString().slice(0, 10);
}

const INPUT_BASE =
  "w-full rounded-xl border bg-zinc-50/75 px-3 text-sm text-zinc-900 placeholder:text-zinc-400 transition-all focus:bg-white focus:outline-none focus:ring-2 dark:bg-zinc-950/60 dark:text-zinc-100 dark:focus:bg-zinc-950";

function inputClass(hasError?: boolean) {
  return `${INPUT_BASE} h-10 ${
    hasError
      ? "border-rose-400 focus:border-rose-500 focus:ring-rose-500/20"
      : "border-zinc-200/90 focus:border-indigo-500 focus:ring-indigo-500/15 dark:border-zinc-800"
  }`;
}

function ModalShell({
  title,
  subtitle,
  icon,
  iconTone,
  onClose,
  children,
}: {
  title: string;
  subtitle: string;
  icon: string;
  iconTone: string;
  onClose: () => void;
  children: ReactNode;
}) {
  const titleId = useId();

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby={titleId}
      className="fixed inset-0 z-50 flex items-end justify-center bg-zinc-950/50 p-0 backdrop-blur-[3px] sm:items-center sm:p-4"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-t-2xl border border-zinc-200/90 bg-white shadow-2xl shadow-zinc-950/20 dark:border-zinc-800 dark:bg-zinc-900 sm:rounded-2xl">
        <div className="flex items-start justify-between gap-3 border-b border-zinc-100 px-6 py-4 dark:border-zinc-800/80">
          <div className="flex items-center gap-3">
            <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${iconTone}`}>
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth={1.75}
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
                className="h-4 w-4"
              >
                <path d={icon} />
              </svg>
            </span>
            <div>
              <h3 id={titleId} className="text-base font-semibold tracking-tight text-zinc-900 dark:text-zinc-50">
                {title}
              </h3>
              <p className="text-xs text-zinc-500 dark:text-zinc-400">{subtitle}</p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="rounded-lg p-1.5 text-zinc-400 transition-colors hover:bg-zinc-100 hover:text-zinc-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 dark:hover:bg-zinc-800 dark:hover:text-zinc-200"
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.75} className="h-4 w-4">
              <path strokeLinecap="round" strokeLinejoin="round" d="M18 6 6 18M6 6l12 12" />
            </svg>
          </button>
        </div>

        <div className="p-6">{children}</div>
      </div>
    </div>
  );
}

function FormBanner({ type, message }: { type: "error" | "success"; message: string }) {
  return (
    <div
      role="alert"
      className={`rounded-xl border px-3.5 py-2.5 text-xs font-medium ${
        type === "success"
          ? "border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-300"
          : "border-rose-200 bg-rose-50 text-rose-700 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-300"
      }`}
    >
      {message}
    </div>
  );
}

export function AddTaskModal({
  users,
  currentUser,
  defaultAssigneeId,
  onClose,
  onTaskCreated,
}: {
  users: AuthUser[];
  currentUser: AuthUser | null;
  defaultAssigneeId?: number;
  onClose: () => void;
  onTaskCreated: (task: ApiTask) => void;
}) {
  const defaultAssignee = defaultAssigneeId ?? users[0]?.id ?? currentUser?.id ?? 0;

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState<string>("General");
  const [priority, setPriority] = useState<TaskPriority>("medium");
  const [estimatedHours, setEstimatedHours] = useState("4");
  const [acceptanceCriteria, setAcceptanceCriteria] = useState("");
  const [assignedTo, setAssignedTo] = useState<number>(defaultAssignee);
  const [status, setStatus] = useState<TaskStatus>("pending");
  const [dueDate, setDueDate] = useState(() => offsetDate(2));
  const [loading, setLoading] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);
  const [errors, setErrors] = useState<{ title?: string; description?: string; dueDate?: string }>({});

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setServerError(null);

    const nextErrors: typeof errors = {};
    if (title.trim().length < 3) nextErrors.title = "Enter a task title (at least 3 characters).";
    if (!description.trim()) nextErrors.description = "Enter a short task description.";
    if (!dueDate) nextErrors.dueDate = "Select a due date.";

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    const assignerId = currentUser?.id ?? users[0]?.id;
    const assigneeId = assignedTo || assignerId;
    if (!assignerId || !assigneeId) {
      setServerError("Please sign in first so an assigner user is available.");
      return;
    }

    const parsedHours = Math.max(1, Math.min(200, Number(estimatedHours) || 4));

    setErrors({});
    setLoading(true);
    try {
      const created = await createTaskRequest({
        title: title.trim(),
        description: description.trim(),
        category,
        priority,
        estimated_hours: parsedHours,
        acceptance_criteria: acceptanceCriteria.trim() || null,
        assigned_by: assignerId,
        assigned_to: assigneeId,
        status,
        due_date: new Date(`${dueDate}T12:00:00Z`).toISOString(),
      });
      onTaskCreated(created);
      onClose();
    } catch (err) {
      setServerError(err instanceof Error ? err.message : "Could not create task.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <ModalShell
      title="Create Task"
      subtitle="Saves directly to your FastAPI backend via POST /tasks/."
      icon="M9 5H7a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2h-2M9 5a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2M12 11v6M9 14h6"
      iconTone="bg-indigo-50 text-indigo-600 dark:bg-indigo-500/15 dark:text-indigo-400"
      onClose={onClose}
    >
      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        {serverError && <FormBanner type="error" message={serverError} />}

        <div>
          <div className="mb-1.5 flex items-center justify-between">
            <label htmlFor="task-title" className="text-xs font-medium text-zinc-700 dark:text-zinc-300">
              Task Title <span className="text-rose-500">*</span>
            </label>
            <span className="text-[11px] text-zinc-400">{title.length}/250</span>
          </div>
          <input
            id="task-title"
            autoFocus
            maxLength={250}
            type="text"
            value={title}
            onChange={(e) => {
              setTitle(e.target.value);
              if (errors.title) setErrors((prev) => ({ ...prev, title: undefined }));
            }}
            placeholder="e.g. Implement task filtering endpoint"
            className={inputClass(Boolean(errors.title))}
          />
          {errors.title && <p className="mt-1 text-xs text-rose-600 dark:text-rose-400">{errors.title}</p>}
        </div>

        <div>
          <label htmlFor="task-desc" className="mb-1.5 block text-xs font-medium text-zinc-700 dark:text-zinc-300">
            Description <span className="text-rose-500">*</span>
          </label>
          <textarea
            id="task-desc"
            rows={3}
            value={description}
            onChange={(e) => {
              setDescription(e.target.value);
              if (errors.description) setErrors((prev) => ({ ...prev, description: undefined }));
            }}
            placeholder="Describe what needs to be done..."
            className={`${INPUT_BASE} resize-none py-2.5 ${
              errors.description
                ? "border-rose-400 focus:border-rose-500 focus:ring-rose-500/20"
                : "border-zinc-200/90 focus:border-indigo-500 focus:ring-indigo-500/15 dark:border-zinc-800"
            }`}
          />
          {errors.description && (
            <p className="mt-1 text-xs text-rose-600 dark:text-rose-400">{errors.description}</p>
          )}
        </div>

        {/* Category, Priority & Est. Hours */}
        <div className="grid grid-cols-3 gap-2.5">
          <div>
            <label htmlFor="task-category" className="mb-1.5 block text-xs font-medium text-zinc-700 dark:text-zinc-300">
              Module
            </label>
            <select
              id="task-category"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className={inputClass()}
            >
              {CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="task-priority" className="mb-1.5 block text-xs font-medium text-zinc-700 dark:text-zinc-300">
              Priority
            </label>
            <select
              id="task-priority"
              value={priority}
              onChange={(e) => setPriority(e.target.value as TaskPriority)}
              className={inputClass()}
            >
              {PRIORITIES.map((p) => (
                <option key={p.value} value={p.value}>
                  {p.label}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="task-hours" className="mb-1.5 block text-xs font-medium text-zinc-700 dark:text-zinc-300">
              Est. Hours
            </label>
            <input
              id="task-hours"
              type="number"
              min={1}
              max={200}
              value={estimatedHours}
              onChange={(e) => setEstimatedHours(e.target.value)}
              className={inputClass()}
            />
          </div>
        </div>

        <div>
          <label htmlFor="task-criteria" className="mb-1.5 block text-xs font-medium text-zinc-700 dark:text-zinc-300">
            Acceptance Criteria
          </label>
          <input
            id="task-criteria"
            type="text"
            value={acceptanceCriteria}
            onChange={(e) => setAcceptanceCriteria(e.target.value)}
            placeholder="e.g. Unit tests pass and PR reviewed"
            className={inputClass()}
          />
        </div>

        {/* Initial Status */}
        <div>
          <span className="mb-1.5 block text-xs font-medium text-zinc-700 dark:text-zinc-300">
            Status
          </span>
          <div className="grid grid-cols-4 gap-1 rounded-xl border border-zinc-200/80 bg-zinc-50/70 p-1 dark:border-zinc-800 dark:bg-zinc-950/60">
            {STATUSES.map((s) => {
              const active = status === s.value;
              return (
                <button
                  key={s.value}
                  type="button"
                  onClick={() => setStatus(s.value)}
                  aria-pressed={active}
                  className={`rounded-lg py-1.5 text-xs font-medium transition-all ${
                    active
                      ? "bg-white text-indigo-600 shadow-xs dark:bg-zinc-800 dark:text-indigo-400"
                      : "text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-200"
                  }`}
                >
                  {s.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Assignee */}
        <div>
          <label htmlFor="task-assignee" className="mb-1.5 block text-xs font-medium text-zinc-700 dark:text-zinc-300">
            Assign To
          </label>
          {users.length > 0 ? (
            <select
              id="task-assignee"
              value={assignedTo}
              onChange={(e) => setAssignedTo(Number(e.target.value))}
              className={inputClass()}
            >
              {users.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.name} ({u.role} · #{u.id})
                </option>
              ))}
            </select>
          ) : (
            <input
              id="task-assignee"
              type="number"
              min={1}
              value={assignedTo || ""}
              onChange={(e) => setAssignedTo(Number(e.target.value))}
              placeholder="Assignee user ID"
              className={inputClass()}
            />
          )}
        </div>

        {/* Due Date */}
        <div>
          <div className="mb-1.5 flex items-center justify-between">
            <label htmlFor="task-due" className="text-xs font-medium text-zinc-700 dark:text-zinc-300">
              Due Date <span className="text-rose-500">*</span>
            </label>
            <div className="flex gap-1.5">
              {[
                { label: "Today", days: 0 },
                { label: "Tomorrow", days: 1 },
                { label: "+1 Week", days: 7 },
              ].map((preset) => (
                <button
                  key={preset.label}
                  type="button"
                  onClick={() => {
                    setDueDate(offsetDate(preset.days));
                    if (errors.dueDate) setErrors((prev) => ({ ...prev, dueDate: undefined }));
                  }}
                  className="rounded-md bg-zinc-100 px-2 py-0.5 text-[11px] font-medium text-zinc-600 hover:bg-zinc-200 dark:bg-zinc-800 dark:text-zinc-300 dark:hover:bg-zinc-700"
                >
                  {preset.label}
                </button>
              ))}
            </div>
          </div>
          <input
            id="task-due"
            type="date"
            value={dueDate}
            onChange={(e) => {
              setDueDate(e.target.value);
              if (errors.dueDate) setErrors((prev) => ({ ...prev, dueDate: undefined }));
            }}
            className={inputClass(Boolean(errors.dueDate))}
          />
          {errors.dueDate && <p className="mt-1 text-xs text-rose-600 dark:text-rose-400">{errors.dueDate}</p>}
        </div>

        <div className="flex items-center justify-end gap-2.5 border-t border-zinc-100 pt-4 dark:border-zinc-800/80">
          <button
            type="button"
            onClick={onClose}
            className="h-9 rounded-xl border border-zinc-200 px-4 text-xs font-medium text-zinc-600 transition-colors hover:bg-zinc-100 dark:border-zinc-800 dark:text-zinc-300 dark:hover:bg-zinc-800"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={loading}
            className="inline-flex h-9 items-center gap-2 rounded-xl bg-indigo-600 px-4 text-xs font-semibold text-white shadow-sm shadow-indigo-600/20 transition-all hover:bg-indigo-500 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-60"
          >
            {loading && (
              <span
                aria-hidden="true"
                className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-white/30 border-t-white"
              />
            )}
            {loading ? "Saving..." : "Create Task"}
          </button>
        </div>
      </form>
    </ModalShell>
  );
}

export function AddEmployeeModal({
  defaultManagerId = 1,
  onClose,
  onEmployeeCreated,
}: {
  defaultManagerId?: number;
  onClose: () => void;
  onEmployeeCreated?: (user: AuthUser) => void;
}) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<(typeof EMPLOYEE_ROLES)[number]["value"]>("employee");
  const [managerId, setManagerId] = useState(String(defaultManagerId));
  const [loading, setLoading] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<{
    name?: string;
    email?: string;
    managerId?: string;
  }>({});
  const [createdUser, setCreatedUser] = useState<AuthUser | null>(null);

  const resetForm = () => {
    setName("");
    setEmail("");
    setRole("employee");
    setManagerId(String(defaultManagerId));
    setServerError(null);
    setFieldErrors({});
    setCreatedUser(null);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setServerError(null);

    const nextErrors: typeof fieldErrors = {};
    const trimmedName = name.trim();
    const trimmedEmail = email.trim();
    const parsedManagerId = Number(managerId.trim());

    if (trimmedName.length < 2) nextErrors.name = "Name must be at least 2 characters.";
    if (!trimmedEmail || !/^\S+@\S+\.\S+$/.test(trimmedEmail)) {
      nextErrors.email = "Enter a valid work email address.";
    }
    if (!Number.isInteger(parsedManagerId) || parsedManagerId <= 0) {
      nextErrors.managerId = "Manager ID must be a positive whole number.";
    }

    if (Object.keys(nextErrors).length > 0) {
      setFieldErrors(nextErrors);
      return;
    }

    setFieldErrors({});
    setLoading(true);
    try {
      const created = await createEmployeeRequest({
        name: trimmedName,
        email: trimmedEmail,
        role,
        manager_id: parsedManagerId,
      });
      setCreatedUser(created);
      onEmployeeCreated?.(created);
    } catch (err) {
      setServerError(err instanceof Error ? err.message : "Could not register employee.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <ModalShell
      title="Add Team Employee"
      subtitle="Creates an employee account via /auth/register/employee."
      icon="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2M9 7a4 4 0 1 0 0 8 4 4 0 0 0 0-8zM19 8v6M22 11h-6"
      iconTone="bg-emerald-50 text-emerald-600 dark:bg-emerald-500/15 dark:text-emerald-400"
      onClose={onClose}
    >
      {createdUser ? (
        <div className="space-y-4">
          <FormBanner
            type="success"
            message={`${createdUser.name} has been added to your workspace.`}
          />
          <div className="rounded-xl border border-zinc-200/80 bg-zinc-50/70 p-4 text-xs dark:border-zinc-800 dark:bg-zinc-950/60">
            <div className="grid grid-cols-2 gap-y-2.5">
              <span className="text-zinc-400">User ID</span>
              <span className="font-mono font-semibold text-zinc-900 dark:text-zinc-100">
                #{createdUser.id}
              </span>
              <span className="text-zinc-400">Email</span>
              <span className="truncate font-medium text-zinc-900 dark:text-zinc-100">
                {createdUser.email}
              </span>
              <span className="text-zinc-400">Role</span>
              <span className="capitalize font-medium text-zinc-900 dark:text-zinc-100">
                {createdUser.role}
              </span>
              <span className="text-zinc-400">Manager ID</span>
              <span className="font-mono font-medium text-zinc-900 dark:text-zinc-100">
                {createdUser.manager_id ?? "—"}
              </span>
            </div>
          </div>
          <div className="flex justify-end gap-2.5 pt-1">
            <button
              type="button"
              onClick={resetForm}
              className="h-9 rounded-xl border border-zinc-200 px-3.5 text-xs font-medium text-zinc-700 hover:bg-zinc-100 dark:border-zinc-800 dark:text-zinc-300 dark:hover:bg-zinc-800"
            >
              Add Another
            </button>
            <button
              type="button"
              onClick={onClose}
              className="h-9 rounded-xl bg-indigo-600 px-4 text-xs font-semibold text-white hover:bg-indigo-500"
            >
              Done
            </button>
          </div>
        </div>
      ) : (
        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          {serverError && <FormBanner type="error" message={serverError} />}

          <div>
            <label htmlFor="emp-name" className="mb-1.5 block text-xs font-medium text-zinc-700 dark:text-zinc-300">
              Full Name <span className="text-rose-500">*</span>
            </label>
            <input
              id="emp-name"
              autoFocus
              type="text"
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                if (fieldErrors.name) setFieldErrors((p) => ({ ...p, name: undefined }));
              }}
              placeholder="e.g. Priya Nair"
              className={inputClass(Boolean(fieldErrors.name))}
            />
            {fieldErrors.name && (
              <p className="mt-1 text-xs text-rose-600 dark:text-rose-400">{fieldErrors.name}</p>
            )}
          </div>

          <div>
            <label htmlFor="emp-email" className="mb-1.5 block text-xs font-medium text-zinc-700 dark:text-zinc-300">
              Work Email <span className="text-rose-500">*</span>
            </label>
            <input
              id="emp-email"
              type="email"
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                if (fieldErrors.email) setFieldErrors((p) => ({ ...p, email: undefined }));
              }}
              placeholder="priya@company.com"
              className={inputClass(Boolean(fieldErrors.email))}
            />
            {fieldErrors.email && (
              <p className="mt-1 text-xs text-rose-600 dark:text-rose-400">{fieldErrors.email}</p>
            )}
          </div>

          <div>
            <span className="mb-1.5 block text-xs font-medium text-zinc-700 dark:text-zinc-300">
              Workspace Role
            </span>
            <div className="grid grid-cols-3 gap-2">
              {EMPLOYEE_ROLES.map((item) => {
                const active = role === item.value;
                return (
                  <button
                    key={item.value}
                    type="button"
                    onClick={() => setRole(item.value)}
                    aria-pressed={active}
                    className={`rounded-xl border p-2.5 text-left transition-all ${
                      active
                        ? "border-indigo-500/60 bg-indigo-50/80 dark:border-indigo-500/40 dark:bg-indigo-500/15"
                        : "border-zinc-200/80 bg-zinc-50/60 hover:bg-zinc-100 dark:border-zinc-800 dark:bg-zinc-950/60 dark:hover:bg-zinc-800"
                    }`}
                  >
                    <p
                      className={`text-xs font-semibold ${
                        active ? "text-indigo-700 dark:text-indigo-300" : "text-zinc-800 dark:text-zinc-200"
                      }`}
                    >
                      {item.label}
                    </p>
                    <p className="mt-0.5 text-[10px] leading-tight text-zinc-500 dark:text-zinc-400">
                      {item.hint}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <div className="mb-1.5 flex items-center justify-between">
              <label htmlFor="emp-manager" className="text-xs font-medium text-zinc-700 dark:text-zinc-300">
                Reporting Manager ID <span className="text-rose-500">*</span>
              </label>
              <span className="text-[11px] text-zinc-400">Must exist in users table</span>
            </div>
            <input
              id="emp-manager"
              type="number"
              min={1}
              value={managerId}
              onChange={(e) => {
                setManagerId(e.target.value);
                if (fieldErrors.managerId) setFieldErrors((p) => ({ ...p, managerId: undefined }));
              }}
              className={inputClass(Boolean(fieldErrors.managerId))}
            />
            {fieldErrors.managerId && (
              <p className="mt-1 text-xs text-rose-600 dark:text-rose-400">
                {fieldErrors.managerId}
              </p>
            )}
          </div>

          <div className="flex items-center justify-end gap-2.5 border-t border-zinc-100 pt-4 dark:border-zinc-800/80">
            <button
              type="button"
              onClick={onClose}
              className="h-9 rounded-xl border border-zinc-200 px-4 text-xs font-medium text-zinc-600 transition-colors hover:bg-zinc-100 dark:border-zinc-800 dark:text-zinc-300 dark:hover:bg-zinc-800"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="inline-flex h-9 items-center gap-2 rounded-xl bg-indigo-600 px-4 text-xs font-semibold text-white shadow-sm shadow-indigo-600/20 transition-all hover:bg-indigo-500 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {loading && (
                <span
                  aria-hidden="true"
                  className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-white/30 border-t-white"
                />
              )}
              {loading ? "Adding..." : "Add Employee"}
            </button>
          </div>
        </form>
      )}
    </ModalShell>
  );
}
