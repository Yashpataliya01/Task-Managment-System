"use client";

import { useMemo, useState } from "react";
import { AddTaskModal } from "@/src/components/dashboard/quick-modals";
import { STATUS_META } from "@/src/components/dashboard/task-data";
import { TaskDetailDrawer } from "@/src/components/dashboard/task-detail-drawer";
import {
  WorkspaceAuthPrompt,
  WorkspaceErrorBanner,
  WorkspaceSkeleton,
} from "@/src/components/dashboard/workspace-state";
import type { ApiTask, TaskStatus } from "@/src/lib/api";
import { useWorkspaceData } from "@/src/lib/use-workspace-data";

const COLUMNS: TaskStatus[] = ["pending", "active", "review", "completed"];

export default function KanbanBoardPage() {
  const {
    tasks,
    setTasks,
    users,
    usersById,
    currentUser,
    loading,
    authRequired,
    error,
    reload,
    handleStatusChange,
    handleUpdateTask,
    handleDeleteTask,
  } = useWorkspaceData();

  const [draggedTaskId, setDraggedTaskId] = useState<number | null>(null);
  const [dragOverCol, setDragOverCol] = useState<TaskStatus | null>(null);
  const [selectedTaskId, setSelectedTaskId] = useState<number | null>(null);
  const [createOpen, setCreateOpen] = useState(false);

  const grouped = useMemo(() => {
    const map: Record<TaskStatus, ApiTask[]> = {
      pending: [],
      active: [],
      review: [],
      completed: [],
    };
    for (const task of tasks) {
      map[task.status].push(task);
    }
    return map;
  }, [tasks]);

  const selectedTask = tasks.find((t) => t.id === selectedTaskId) ?? null;

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className="text-xl font-semibold tracking-tight text-zinc-900 dark:text-zinc-50">
            Kanban Board
          </h2>
          <p className="text-sm text-zinc-500 dark:text-zinc-400">
            Drag and drop cards between columns or click any card to inspect and reassign.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setCreateOpen(true)}
          className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 text-xs font-semibold text-white shadow-sm shadow-indigo-600/20 hover:bg-indigo-500"
        >
          + New Task
        </button>
      </div>

      {authRequired ? (
        <WorkspaceAuthPrompt />
      ) : loading ? (
        <WorkspaceSkeleton />
      ) : (
        <>
          {error && <WorkspaceErrorBanner error={error} onRetry={reload} />}

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
            {COLUMNS.map((col, colIdx) => {
              const meta = STATUS_META[col];
              const items = grouped[col];
              const totalHours = items.reduce((sum, t) => sum + (t.estimated_hours ?? 4), 0);
              const isOver = dragOverCol === col;

              return (
                <section
                  key={col}
                  onDragOver={(e) => {
                    e.preventDefault();
                    setDragOverCol(col);
                  }}
                  onDragLeave={() => setDragOverCol(null)}
                  onDrop={() => {
                    setDragOverCol(null);
                    if (draggedTaskId !== null) {
                      void handleStatusChange(draggedTaskId, col);
                      setDraggedTaskId(null);
                    }
                  }}
                  className={`flex min-h-[420px] flex-col rounded-2xl border p-3.5 transition-colors ${
                    isOver
                      ? "border-indigo-500 bg-indigo-50/40 dark:bg-indigo-500/10"
                      : "border-zinc-200/80 bg-zinc-100/60 dark:border-zinc-800/80 dark:bg-zinc-900/50"
                  }`}
                >
                  {/* Column Header */}
                  <div className="mb-3 flex items-center justify-between px-1">
                    <div className="flex items-center gap-2">
                      <span className={`h-2.5 w-2.5 rounded-full ${meta.dot}`} />
                      <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-700 dark:text-zinc-200">
                        {meta.label}
                      </h3>
                      <span className="rounded-full bg-white px-2 py-0.5 text-[11px] font-semibold text-zinc-600 shadow-2xs dark:bg-zinc-800 dark:text-zinc-300">
                        {items.length}
                      </span>
                    </div>
                    <span className="text-[11px] text-zinc-400">~{totalHours}h</span>
                  </div>

                  {/* Cards */}
                  <div className="flex-1 space-y-2.5">
                    {items.length === 0 ? (
                      <div className="rounded-xl border border-dashed border-zinc-200 p-6 text-center text-xs text-zinc-400 dark:border-zinc-800">
                        Drop tasks here
                      </div>
                    ) : (
                      items.map((task) => {
                        const assignee = usersById[task.assigned_to]?.name ?? `#${task.assigned_to}`;
                        return (
                          <article
                            key={task.id}
                            draggable
                            onDragStart={() => setDraggedTaskId(task.id)}
                            onDragEnd={() => {
                              setDraggedTaskId(null);
                              setDragOverCol(null);
                            }}
                            onClick={() => setSelectedTaskId(task.id)}
                            className="cursor-pointer rounded-xl border border-zinc-200/80 bg-white p-3.5 shadow-2xs transition-all hover:-translate-y-0.5 hover:shadow-md dark:border-zinc-800 dark:bg-zinc-900"
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="rounded bg-zinc-100 px-2 py-0.5 text-[10px] font-semibold text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300">
                                {task.category || "General"}
                              </span>
                              <span className="text-[10px] font-semibold capitalize text-zinc-400">
                                {task.priority || "medium"} · ~{task.estimated_hours ?? 4}h
                              </span>
                            </div>

                            <h4 className="mt-2 text-xs font-semibold text-zinc-900 dark:text-zinc-100">
                              {task.title}
                            </h4>
                            <p className="mt-1 line-clamp-2 text-[11px] text-zinc-500 dark:text-zinc-400">
                              {task.description}
                            </p>

                            <div
                              className="mt-3 flex items-center justify-between border-t border-zinc-100 pt-2.5 dark:border-zinc-800/80"
                              onClick={(e) => e.stopPropagation()}
                            >
                              <span className="truncate text-[11px] font-medium text-zinc-600 dark:text-zinc-300">
                                {assignee}
                              </span>
                              <div className="flex items-center gap-1">
                                {colIdx > 0 && (
                                  <button
                                    type="button"
                                    title={`Move to ${STATUS_META[COLUMNS[colIdx - 1]].label}`}
                                    onClick={() =>
                                      void handleStatusChange(task.id, COLUMNS[colIdx - 1])
                                    }
                                    className="rounded px-1.5 py-0.5 text-[11px] text-zinc-400 hover:bg-zinc-100 hover:text-zinc-700 dark:hover:bg-zinc-800"
                                  >
                                    ←
                                  </button>
                                )}
                                {colIdx < COLUMNS.length - 1 && (
                                  <button
                                    type="button"
                                    title={`Move to ${STATUS_META[COLUMNS[colIdx + 1]].label}`}
                                    onClick={() =>
                                      void handleStatusChange(task.id, COLUMNS[colIdx + 1])
                                    }
                                    className="rounded px-1.5 py-0.5 text-[11px] text-zinc-400 hover:bg-zinc-100 hover:text-zinc-700 dark:hover:bg-zinc-800"
                                  >
                                    →
                                  </button>
                                )}
                              </div>
                            </div>
                          </article>
                        );
                      })
                    )}
                  </div>
                </section>
              );
            })}
          </div>
        </>
      )}

      {createOpen && (
        <AddTaskModal
          users={users}
          currentUser={currentUser}
          onClose={() => setCreateOpen(false)}
          onTaskCreated={(created) => setTasks((prev) => [created, ...prev])}
        />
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
