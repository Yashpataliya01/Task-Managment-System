"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import {
  createTaskRequest,
  createTasksBatchRequest,
  generateTasksFromAIRequest,
  type AIGeneratedTask,
  type ApiTask,
  type AuthUser,
  type TaskPriority,
  type TaskStatus,
} from "@/src/lib/api";

interface DraftTaskItem extends AIGeneratedTask {
  assignedTo: number;
  dueDate: string;
  status: TaskStatus;
  selected: boolean;
  savedTask?: ApiTask;
}

interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  text: string;
  filename?: string | null;
  fileSize?: number;
  draftTasks?: DraftTaskItem[];
  error?: boolean;
}

interface AIChatAssistantProps {
  users: AuthUser[];
  currentUser: AuthUser | null;
}

const STARTER_PROMPTS = [
  "Extract full tasks with priorities & acceptance criteria",
  "Split into frontend, backend, database, and QA tasks",
  "Focus on security, API routes, and deployment tasks",
];

const PRIORITY_STYLES: Record<TaskPriority, string> = {
  low: "bg-zinc-100 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300",
  medium: "bg-amber-50 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300",
  high: "bg-orange-50 text-orange-700 dark:bg-orange-500/15 dark:text-orange-300",
  critical: "bg-rose-50 text-rose-700 dark:bg-rose-500/15 dark:text-rose-300",
};

const CATEGORY_STYLES: Record<string, string> = {
  Frontend: "bg-sky-50 text-sky-700 dark:bg-sky-500/15 dark:text-sky-300",
  Backend: "bg-indigo-50 text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-300",
  Database: "bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300",
  Security: "bg-rose-50 text-rose-700 dark:bg-rose-500/15 dark:text-rose-300",
  Testing: "bg-violet-50 text-violet-700 dark:bg-violet-500/15 dark:text-violet-300",
  DevOps: "bg-amber-50 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300",
};

function offsetDaysISO(days: number): string {
  const d = new Date();
  d.setDate(d.getDate() + Math.max(1, days));
  return d.toISOString().slice(0, 10);
}

function formatBytes(bytes?: number): string {
  if (!bytes) return "";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

const INITIAL_MESSAGES: ChatMessage[] = [
  {
    id: "welcome",
    role: "assistant",
    text: "Upload a project PDF or describe what you need. I will generate complete tasks with category, priority, estimated hours, acceptance criteria, and suggested due dates — and you can assign each task to a different teammate before saving.",
  },
];

export function AIChatAssistant({ users, currentUser }: AIChatAssistantProps) {
  const [messages, setMessages] = useState<ChatMessage[]>(INITIAL_MESSAGES);
  const [prompt, setPrompt] = useState("");
  const [attachedFile, setAttachedFile] = useState<File | null>(null);
  const [autoCreate, setAutoCreate] = useState(false);
  const [defaultAssigneeId, setDefaultAssigneeId] = useState<number>(
    currentUser?.id ?? users[0]?.id ?? 0,
  );
  const [generating, setGenerating] = useState(false);
  const [savingKey, setSavingKey] = useState<string | null>(null);
  const [editingKey, setEditingKey] = useState<string | null>(null);
  const [dragging, setDragging] = useState(false);
  const [fileError, setFileError] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const endRef = useRef<HTMLDivElement>(null);

  const resolvedDefaultAssignee = useMemo(
    () => defaultAssigneeId || currentUser?.id || users[0]?.id || 0,
    [defaultAssigneeId, currentUser, users],
  );

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, generating]);

  const handleFilePick = (file: File | null) => {
    setFileError(null);
    if (!file) return;
    const isPdf =
      file.type === "application/pdf" || file.name.toLowerCase().endsWith(".pdf");
    if (!isPdf) {
      setFileError("Please attach a valid .pdf file.");
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      setFileError("PDF file must be 10 MB or smaller.");
      return;
    }
    setAttachedFile(file);
  };

  const handleSend = async (e?: FormEvent) => {
    e?.preventDefault();
    if (generating) return;

    const cleanPrompt = prompt.trim();
    if (!attachedFile && !cleanPrompt) {
      setFileError("Attach a PDF or enter instructions for the AI assistant.");
      return;
    }

    setFileError(null);
    const currentFile = attachedFile;

    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      role: "user",
      text: cleanPrompt || "Generate full tasks from this PDF document.",
      filename: currentFile?.name ?? null,
      fileSize: currentFile?.size,
    };

    setMessages((prev) => [...prev, userMsg]);
    setPrompt("");
    setAttachedFile(null);
    setGenerating(true);

    try {
      const formData = new FormData();
      if (currentFile) formData.append("file", currentFile);
      formData.append("instruction", cleanPrompt);
      formData.append("auto_create", String(autoCreate));
      if (resolvedDefaultAssignee) {
        formData.append("assigned_to", String(resolvedDefaultAssignee));
      }

      const res = await generateTasksFromAIRequest(formData);

      const draftTasks: DraftTaskItem[] = res.generated_tasks.map((task, idx) => {
        const saved = res.created_tasks[idx];
        return {
          ...task,
          assignedTo: saved?.assigned_to ?? resolvedDefaultAssignee,
          dueDate: saved
            ? saved.due_date.slice(0, 10)
            : offsetDaysISO(task.suggested_due_days),
          status: saved?.status ?? "pending",
          selected: true,
          savedTask: saved,
        };
      });

      setMessages((prev) => [
        ...prev,
        {
          id: `a-${Date.now()}`,
          role: "assistant",
          text: res.reply,
          filename: res.filename,
          draftTasks,
        },
      ]);
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        {
          id: `err-${Date.now()}`,
          role: "assistant",
          text: err instanceof Error ? err.message : "Failed to generate tasks.",
          error: true,
        },
      ]);
    } finally {
      setGenerating(false);
    }
  };

  const updateDraft = (msgId: string, idx: number, patch: Partial<DraftTaskItem>) => {
    setMessages((prev) =>
      prev.map((m) => {
        if (m.id !== msgId || !m.draftTasks) return m;
        return {
          ...m,
          draftTasks: m.draftTasks.map((t, i) => (i === idx ? { ...t, ...patch } : t)),
        };
      }),
    );
  };

  const toggleAllDrafts = (msgId: string, selectAll: boolean) => {
    setMessages((prev) =>
      prev.map((m) => {
        if (m.id !== msgId || !m.draftTasks) return m;
        return {
          ...m,
          draftTasks: m.draftTasks.map((t) =>
            t.savedTask ? t : { ...t, selected: selectAll },
          ),
        };
      }),
    );
  };

  const roundRobinAssign = (msgId: string) => {
    if (users.length === 0) return;
    // Prefer employees first when distributing, fall back to all users
    const pool = users.filter((u) => u.role.toLowerCase() === "employee");
    const targetPool = pool.length > 0 ? pool : users;

    setMessages((prev) =>
      prev.map((m) => {
        if (m.id !== msgId || !m.draftTasks) return m;
        return {
          ...m,
          draftTasks: m.draftTasks.map((t, idx) =>
            t.savedTask
              ? t
              : { ...t, assignedTo: targetPool[idx % targetPool.length].id },
          ),
        };
      }),
    );
  };

  const saveSingleTask = async (msgId: string, idx: number, draft: DraftTaskItem) => {
    const assignerId = currentUser?.id ?? users[0]?.id;
    const targetAssignee = draft.assignedTo || resolvedDefaultAssignee || assignerId;
    if (!assignerId || !targetAssignee) {
      setFileError("Please sign in to save tasks.");
      return;
    }

    const key = `${msgId}-${idx}`;
    setSavingKey(key);
    try {
      const created = await createTaskRequest({
        title: draft.title.slice(0, 250),
        description: draft.description,
        category: draft.category,
        priority: draft.priority,
        estimated_hours: draft.estimated_hours,
        acceptance_criteria: draft.acceptance_criteria || null,
        assigned_by: assignerId,
        assigned_to: targetAssignee,
        status: draft.status,
        due_date: new Date(`${draft.dueDate}T12:00:00Z`).toISOString(),
      });
      updateDraft(msgId, idx, { savedTask: created, selected: true });
      if (editingKey === key) setEditingKey(null);
    } catch (err) {
      setFileError(err instanceof Error ? err.message : "Failed to save task.");
    } finally {
      setSavingKey(null);
    }
  };

  const saveSelectedTasks = async (msg: ChatMessage) => {
    if (!msg.draftTasks) return;
    const assignerId = currentUser?.id ?? users[0]?.id;
    if (!assignerId) {
      setFileError("Please sign in to save tasks.");
      return;
    }

    const pending = msg.draftTasks
      .map((t, idx) => ({ t, idx }))
      .filter(({ t }) => t.selected && !t.savedTask);
    if (pending.length === 0) return;

    setSavingKey(`batch-${msg.id}`);
    try {
      const createdList = await createTasksBatchRequest(
        pending.map(({ t }) => ({
          title: t.title.slice(0, 250),
          description: t.description,
          category: t.category,
          priority: t.priority,
          estimated_hours: t.estimated_hours,
          acceptance_criteria: t.acceptance_criteria || null,
          assigned_by: assignerId,
          assigned_to: t.assignedTo || resolvedDefaultAssignee || assignerId,
          status: t.status,
          due_date: new Date(`${t.dueDate}T12:00:00Z`).toISOString(),
        })),
      );

      setMessages((prev) =>
        prev.map((m) => {
          if (m.id !== msg.id || !m.draftTasks) return m;
          const savedByIdx = new Map<number, ApiTask>();
          pending.forEach(({ idx }, pos) => {
            if (createdList[pos]) savedByIdx.set(idx, createdList[pos]);
          });
          return {
            ...m,
            draftTasks: m.draftTasks.map((d, idx) =>
              savedByIdx.has(idx)
                ? { ...d, savedTask: savedByIdx.get(idx), selected: true }
                : d,
            ),
          };
        }),
      );
    } catch (err) {
      setFileError(err instanceof Error ? err.message : "Failed to save selected tasks.");
    } finally {
      setSavingKey(null);
    }
  };

  return (
    <div
      onDragOver={(e) => {
        e.preventDefault();
        setDragging(true);
      }}
      onDragLeave={() => setDragging(false)}
      onDrop={(e) => {
        e.preventDefault();
        setDragging(false);
        handleFilePick(e.dataTransfer.files?.[0] ?? null);
      }}
      className={`relative flex h-[calc(100vh-8.5rem)] min-h-[580px] flex-col overflow-hidden rounded-2xl border bg-white shadow-sm transition-all dark:bg-zinc-900/85 ${
        dragging
          ? "border-indigo-500 ring-2 ring-indigo-500/25"
          : "border-zinc-200/80 dark:border-zinc-800/80"
      }`}
    >
      {/* Drag overlay */}
      {dragging && (
        <div className="pointer-events-none absolute inset-0 z-30 flex items-center justify-center bg-indigo-500/10 backdrop-blur-[2px]">
          <div className="rounded-2xl border border-indigo-400/60 bg-white/95 px-6 py-4 text-sm font-semibold text-indigo-600 shadow-lg dark:bg-zinc-900 dark:text-indigo-300">
            Drop your project PDF here
          </div>
        </div>
      )}

      {/* Top Chat Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-zinc-200/70 bg-gradient-to-r from-indigo-500/[0.04] via-transparent to-violet-500/[0.04] px-5 py-3.5 dark:border-zinc-800/80">
        <div className="flex items-center gap-3">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 to-violet-600 text-white shadow-sm shadow-indigo-500/25">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.75} className="h-4 w-4">
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M12 3l1.8 4.2L18 9l-4.2 1.8L12 15l-1.8-4.2L6 9l4.2-1.8L12 3zM5 16l.8 1.8L7.6 18.6l-1.8.8L5 21.2l-.8-1.8-1.8-.8 1.8-.8L5 16z"
              />
            </svg>
          </span>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-sm font-semibold text-zinc-900 dark:text-zinc-50">
                TaskFlow AI Assistant
              </h3>
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                llama3.2
              </span>
            </div>
            <p className="text-xs text-zinc-500 dark:text-zinc-400">
              Extract full tasks from PDFs & assign each task to any team member
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <Link
            href="/dashboard"
            className="rounded-xl border border-zinc-200 px-3 py-1.5 text-xs font-medium text-zinc-600 transition-colors hover:bg-zinc-50 dark:border-zinc-800 dark:text-zinc-300 dark:hover:bg-zinc-800"
          >
            Overview →
          </Link>
          <button
            type="button"
            onClick={() => setMessages(INITIAL_MESSAGES)}
            className="rounded-xl border border-zinc-200 px-3 py-1.5 text-xs font-medium text-zinc-600 transition-colors hover:bg-zinc-50 dark:border-zinc-800 dark:text-zinc-300 dark:hover:bg-zinc-800"
          >
            Clear chat
          </button>
        </div>
      </div>

      {/* Messages Thread */}
      <div className="flex-1 space-y-5 overflow-y-auto p-4 [scrollbar-color:rgba(161,161,170,0.35)_transparent] [scrollbar-width:thin] sm:p-6">
        {messages.map((msg) => {
          const isUser = msg.role === "user";
          const drafts = msg.draftTasks ?? [];
          const unsavedCount = drafts.filter((t) => !t.savedTask).length;
          const unsavedSelectedCount = drafts.filter((t) => t.selected && !t.savedTask).length;
          const totalHours = drafts.reduce((sum, t) => sum + (t.estimated_hours || 0), 0);
          const savedCount = drafts.length - unsavedCount;

          return (
            <div
              key={msg.id}
              className={`flex ${isUser ? "justify-end" : "justify-start"}`}
            >
              <div
                className={`rounded-2xl text-sm ${
                  isUser
                    ? "max-w-xl bg-indigo-600 px-4 py-3 text-white shadow-sm shadow-indigo-600/20"
                    : msg.error
                      ? "max-w-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-rose-700 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-300"
                      : "w-full border border-zinc-200/80 bg-zinc-50/70 p-4 text-zinc-800 dark:border-zinc-800/90 dark:bg-zinc-950/60 dark:text-zinc-200 sm:p-5"
                }`}
              >
                {msg.filename && isUser && (
                  <div className="mb-2 inline-flex items-center gap-2 rounded-lg bg-white/15 px-2.5 py-1 text-xs font-medium text-white">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.75} className="h-3.5 w-3.5">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                      <path strokeLinecap="round" strokeLinejoin="round" d="M14 2v6h6" />
                    </svg>
                    <span>{msg.filename}</span>
                    {msg.fileSize ? (
                      <span className="opacity-80">· {formatBytes(msg.fileSize)}</span>
                    ) : null}
                  </div>
                )}

                <p className="leading-relaxed">{msg.text}</p>

                {/* Starter chips */}
                {msg.id === "welcome" && (
                  <div className="mt-3.5 flex flex-wrap gap-2">
                    {STARTER_PROMPTS.map((chip) => (
                      <button
                        key={chip}
                        type="button"
                        onClick={() => setPrompt(chip)}
                        className="rounded-full border border-zinc-200 bg-white px-3 py-1.5 text-xs font-medium text-zinc-600 transition-colors hover:border-indigo-300 hover:text-indigo-600 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300 dark:hover:border-indigo-500/50 dark:hover:text-indigo-300"
                      >
                        {chip}
                      </button>
                    ))}
                  </div>
                )}

                {/* Full Generated Task Cards */}
                {drafts.length > 0 && (
                  <div className="mt-4 space-y-3">
                    {/* Summary & Batch Toolbar */}
                    <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-zinc-200/80 bg-white px-3.5 py-2.5 text-xs dark:border-zinc-800 dark:bg-zinc-900">
                      <div className="flex flex-wrap items-center gap-2 text-zinc-500 dark:text-zinc-400">
                        <span className="font-semibold text-zinc-900 dark:text-zinc-100">
                          {drafts.length} tasks
                        </span>
                        <span>·</span>
                        <span>~{totalHours}h total est.</span>
                        {savedCount > 0 && (
                          <>
                            <span>·</span>
                            <span className="font-medium text-emerald-600 dark:text-emerald-400">
                              {savedCount} saved
                            </span>
                          </>
                        )}
                      </div>

                      {unsavedCount > 0 && (
                        <div className="flex flex-wrap items-center gap-2">
                          <button
                            type="button"
                            onClick={() =>
                              toggleAllDrafts(
                                msg.id,
                                unsavedSelectedCount < unsavedCount,
                              )
                            }
                            className="rounded-lg border border-zinc-200 px-2.5 py-1 text-[11px] font-medium text-zinc-600 hover:bg-zinc-50 dark:border-zinc-700 dark:text-zinc-300 dark:hover:bg-zinc-800"
                          >
                            {unsavedSelectedCount < unsavedCount
                              ? "Select All"
                              : "Unselect All"}
                          </button>

                          {users.length > 1 && (
                            <button
                              type="button"
                              onClick={() => roundRobinAssign(msg.id)}
                              className="rounded-lg border border-indigo-200 bg-indigo-50/70 px-2.5 py-1 text-[11px] font-semibold text-indigo-600 hover:bg-indigo-100 dark:border-indigo-500/30 dark:bg-indigo-500/15 dark:text-indigo-300"
                            >
                              Auto-Assign Team
                            </button>
                          )}

                          {unsavedSelectedCount > 0 && (
                            <button
                              type="button"
                              disabled={savingKey === `batch-${msg.id}`}
                              onClick={() => void saveSelectedTasks(msg)}
                              className="rounded-lg bg-indigo-600 px-3 py-1 text-[11px] font-semibold text-white shadow-xs hover:bg-indigo-500 disabled:opacity-60"
                            >
                              {savingKey === `batch-${msg.id}`
                                ? "Saving..."
                                : `Create Selected (${unsavedSelectedCount})`}
                            </button>
                          )}
                        </div>
                      )}
                    </div>

                    {/* Task Cards */}
                    <div className="grid grid-cols-1 gap-3 xl:grid-cols-2">
                      {drafts.map((draft, idx) => {
                        const key = `${msg.id}-${idx}`;
                        const saved = draft.savedTask;
                        const isSaving = savingKey === key;
                        const isEditing = editingKey === key;

                        return (
                          <article
                            key={key}
                            className={`flex flex-col justify-between rounded-xl border p-4 transition-all ${
                              saved
                                ? "border-emerald-200/80 bg-emerald-50/30 dark:border-emerald-500/25 dark:bg-emerald-500/[0.04]"
                                : "border-zinc-200/80 bg-white shadow-2xs dark:border-zinc-800 dark:bg-zinc-900"
                            }`}
                          >
                            <div>
                              {/* Top meta row */}
                              <div className="flex items-start justify-between gap-2">
                                <div className="flex min-w-0 items-start gap-2.5">
                                  <input
                                    type="checkbox"
                                    checked={Boolean(saved) || draft.selected}
                                    disabled={Boolean(saved)}
                                    onChange={() =>
                                      updateDraft(msg.id, idx, {
                                        selected: !draft.selected,
                                      })
                                    }
                                    aria-label={`Select ${draft.title}`}
                                    className="mt-1 h-3.5 w-3.5 rounded border-zinc-300 text-indigo-600 focus:ring-indigo-500 dark:border-zinc-700"
                                  />
                                  <div className="min-w-0">
                                    {isEditing ? (
                                      <input
                                        type="text"
                                        value={draft.title}
                                        onChange={(e) =>
                                          updateDraft(msg.id, idx, {
                                            title: e.target.value,
                                          })
                                        }
                                        className="w-full rounded-lg border border-zinc-300 bg-zinc-50 px-2 py-1 text-xs font-semibold text-zinc-900 focus:border-indigo-500 focus:outline-none dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100"
                                      />
                                    ) : (
                                      <h4 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                                        {draft.title}
                                      </h4>
                                    )}

                                    {/* Badges */}
                                    <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                                      <span
                                        className={`rounded-md px-2 py-0.5 text-[10px] font-semibold ${
                                          CATEGORY_STYLES[draft.category] ??
                                          "bg-zinc-100 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300"
                                        }`}
                                      >
                                        {draft.category}
                                      </span>
                                      <span
                                        className={`rounded-md px-2 py-0.5 text-[10px] font-semibold capitalize ${
                                          PRIORITY_STYLES[draft.priority]
                                        }`}
                                      >
                                        {draft.priority}
                                      </span>
                                      <span className="rounded-md bg-zinc-100 px-2 py-0.5 text-[10px] font-medium text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300">
                                        ~{draft.estimated_hours}h
                                      </span>
                                    </div>
                                  </div>
                                </div>

                                <div className="flex shrink-0 items-center gap-1.5">
                                  {!saved && (
                                    <button
                                      type="button"
                                      onClick={() =>
                                        setEditingKey(isEditing ? null : key)
                                      }
                                      className="rounded-lg px-2 py-1 text-[11px] font-medium text-zinc-400 hover:bg-zinc-100 hover:text-zinc-700 dark:hover:bg-zinc-800 dark:hover:text-zinc-200"
                                    >
                                      {isEditing ? "Done" : "Edit"}
                                    </button>
                                  )}

                                  {saved ? (
                                    <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300">
                                      Saved #{saved.id}
                                    </span>
                                  ) : (
                                    <button
                                      type="button"
                                      disabled={isSaving}
                                      onClick={() => void saveSingleTask(msg.id, idx, draft)}
                                      className="rounded-lg bg-indigo-600 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-indigo-500 disabled:opacity-60"
                                    >
                                      {isSaving ? "Saving..." : "+ Save"}
                                    </button>
                                  )}
                                </div>
                              </div>

                              {/* Description */}
                              {isEditing ? (
                                <textarea
                                  rows={2}
                                  value={draft.description}
                                  onChange={(e) =>
                                    updateDraft(msg.id, idx, {
                                      description: e.target.value,
                                    })
                                  }
                                  className="mt-2.5 w-full resize-none rounded-lg border border-zinc-300 bg-zinc-50 p-2 text-xs text-zinc-800 focus:border-indigo-500 focus:outline-none dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-200"
                                />
                              ) : (
                                <p className="mt-2.5 text-xs leading-relaxed text-zinc-600 dark:text-zinc-400">
                                  {draft.description}
                                </p>
                              )}

                              {/* Acceptance Criteria */}
                              {(draft.acceptance_criteria || isEditing) && (
                                <div className="mt-2.5 rounded-lg border border-zinc-200/70 bg-zinc-50/70 px-2.5 py-2 dark:border-zinc-800 dark:bg-zinc-950/60">
                                  <p className="text-[10px] font-semibold uppercase tracking-wider text-zinc-400">
                                    Acceptance Criteria
                                  </p>
                                  {isEditing ? (
                                    <input
                                      type="text"
                                      value={draft.acceptance_criteria}
                                      onChange={(e) =>
                                        updateDraft(msg.id, idx, {
                                          acceptance_criteria: e.target.value,
                                        })
                                      }
                                      className="mt-1 w-full rounded border border-zinc-300 bg-white px-2 py-1 text-xs text-zinc-800 focus:border-indigo-500 focus:outline-none dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200"
                                    />
                                  ) : (
                                    <p className="mt-0.5 text-xs text-zinc-600 dark:text-zinc-300">
                                      {draft.acceptance_criteria}
                                    </p>
                                  )}
                                </div>
                              )}
                            </div>

                            {/* Per-task Assignment, Priority, Status & Due Date Controls */}
                            <div className="mt-3 grid grid-cols-1 gap-2 border-t border-zinc-100 pt-3 dark:border-zinc-800/80 sm:grid-cols-3">
                              <div>
                                <label className="mb-0.5 block text-[10px] font-medium text-zinc-400">
                                  Assignee
                                </label>
                                <select
                                  disabled={Boolean(saved)}
                                  value={draft.assignedTo}
                                  onChange={(e) =>
                                    updateDraft(msg.id, idx, {
                                      assignedTo: Number(e.target.value),
                                    })
                                  }
                                  aria-label={`Assignee for ${draft.title}`}
                                  className="h-8 w-full rounded-lg border border-zinc-200 bg-zinc-50 px-2 text-xs text-zinc-800 focus:border-indigo-500 focus:outline-none disabled:opacity-60 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-200"
                                >
                                  {users.length > 0 ? (
                                    users.map((u) => (
                                      <option key={u.id} value={u.id}>
                                        {u.name} ({u.role})
                                      </option>
                                    ))
                                  ) : (
                                    <option value={draft.assignedTo}>
                                      User #{draft.assignedTo}
                                    </option>
                                  )}
                                </select>
                              </div>

                              <div>
                                <label className="mb-0.5 block text-[10px] font-medium text-zinc-400">
                                  Priority
                                </label>
                                <select
                                  disabled={Boolean(saved)}
                                  value={draft.priority}
                                  onChange={(e) =>
                                    updateDraft(msg.id, idx, {
                                      priority: e.target.value as TaskPriority,
                                    })
                                  }
                                  aria-label={`Priority for ${draft.title}`}
                                  className="h-8 w-full rounded-lg border border-zinc-200 bg-zinc-50 px-2 text-xs capitalize text-zinc-800 focus:border-indigo-500 focus:outline-none disabled:opacity-60 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-200"
                                >
                                  <option value="low">Low</option>
                                  <option value="medium">Medium</option>
                                  <option value="high">High</option>
                                  <option value="critical">Critical</option>
                                </select>
                              </div>

                              <div>
                                <label className="mb-0.5 block text-[10px] font-medium text-zinc-400">
                                  Due Date
                                </label>
                                <input
                                  type="date"
                                  disabled={Boolean(saved)}
                                  value={draft.dueDate}
                                  onChange={(e) =>
                                    updateDraft(msg.id, idx, {
                                      dueDate: e.target.value,
                                    })
                                  }
                                  aria-label={`Due date for ${draft.title}`}
                                  className="h-8 w-full rounded-lg border border-zinc-200 bg-zinc-50 px-2 text-xs text-zinc-800 focus:border-indigo-500 focus:outline-none disabled:opacity-60 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-200"
                                />
                              </div>
                            </div>
                          </article>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            </div>
          );
        })}

        {generating && (
          <div className="flex justify-start">
            <div className="inline-flex items-center gap-3 rounded-2xl border border-zinc-200/80 bg-zinc-50/70 px-4 py-3 text-xs font-medium text-zinc-500 dark:border-zinc-800 dark:bg-zinc-950/60 dark:text-zinc-400">
              <span className="flex gap-1">
                <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-indigo-500 [animation-delay:-0.2s]" />
                <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-indigo-500 [animation-delay:-0.1s]" />
                <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-indigo-500" />
              </span>
              Reading PDF and generating full task breakdown with Ollama...
            </div>
          </div>
        )}
        <div ref={endRef} />
      </div>

      {/* Composer */}
      <form
        onSubmit={handleSend}
        className="border-t border-zinc-200/70 bg-zinc-50/70 p-4 dark:border-zinc-800/80 dark:bg-zinc-950/50"
      >
        {fileError && (
          <p className="mb-2.5 rounded-xl border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-medium text-rose-700 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-300">
            {fileError}
          </p>
        )}

        <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[11px] font-medium text-zinc-400">Default assignee:</span>
            <select
              value={resolvedDefaultAssignee}
              onChange={(e) => setDefaultAssigneeId(Number(e.target.value))}
              aria-label="Default assignee"
              className="h-8 rounded-lg border border-zinc-200 bg-white px-2.5 text-xs text-zinc-700 focus:border-indigo-500 focus:outline-none dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300"
            >
              {users.length > 0 ? (
                users.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.name} ({u.role})
                  </option>
                ))
              ) : (
                <option value={resolvedDefaultAssignee}>Me</option>
              )}
            </select>

            {attachedFile && (
              <span className="inline-flex items-center gap-1.5 rounded-lg border border-indigo-200 bg-indigo-50/90 px-2.5 py-1 text-xs font-medium text-indigo-700 dark:border-indigo-500/30 dark:bg-indigo-500/15 dark:text-indigo-300">
                <span>{attachedFile.name}</span>
                <span className="text-[11px] opacity-75">
                  · {formatBytes(attachedFile.size)}
                </span>
                <button
                  type="button"
                  onClick={() => setAttachedFile(null)}
                  aria-label="Remove attached PDF"
                  className="ml-0.5 rounded px-1 hover:bg-indigo-200/60 dark:hover:bg-indigo-500/30"
                >
                  ×
                </button>
              </span>
            )}
          </div>

          <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-medium text-zinc-600 dark:text-zinc-400">
            <input
              type="checkbox"
              checked={autoCreate}
              onChange={(e) => setAutoCreate(e.target.checked)}
              className="h-3.5 w-3.5 rounded border-zinc-300 text-indigo-600 focus:ring-indigo-500 dark:border-zinc-700"
            />
            Auto-create tasks in DB
          </label>
        </div>

        <div className="flex items-end gap-2">
          <input
            ref={fileInputRef}
            type="file"
            accept=".pdf,application/pdf"
            className="hidden"
            onChange={(e) => {
              handleFilePick(e.target.files?.[0] ?? null);
              e.target.value = "";
            }}
          />

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            title="Attach PDF"
            aria-label="Attach PDF file"
            className="inline-flex h-10 shrink-0 items-center gap-1.5 rounded-xl border border-zinc-200 bg-white px-3 text-xs font-medium text-zinc-700 transition-colors hover:bg-zinc-100 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-200 dark:hover:bg-zinc-800"
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.75} className="h-4 w-4">
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M21.44 11.05l-9.19 9.19a6 6 0 0 1-8.49-8.49l9.19-9.19a4 4 0 0 1 5.66 5.66l-9.2 9.19a2 2 0 0 1-2.83-2.83l8.49-8.48"
              />
            </svg>
            <span className="hidden sm:inline">Attach PDF</span>
          </button>

          <textarea
            rows={1}
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                void handleSend();
              }
            }}
            placeholder="Describe what tasks to extract or drop a PDF here..."
            className="min-h-[40px] max-h-28 flex-1 resize-none rounded-xl border border-zinc-200 bg-white px-3.5 py-2.5 text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/15 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-100"
          />

          <button
            type="submit"
            disabled={generating || (!attachedFile && !prompt.trim())}
            className="inline-flex h-10 shrink-0 items-center gap-1.5 rounded-xl bg-indigo-600 px-4 text-xs font-semibold text-white shadow-sm shadow-indigo-600/20 transition-all hover:bg-indigo-500 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50"
          >
            Send
          </button>
        </div>
      </form>
    </div>
  );
}

export default AIChatAssistant;
