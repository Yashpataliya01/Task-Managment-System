"use client";

import { useSearchParams } from "next/navigation";
import { Suspense, useMemo, useState } from "react";
import { AddTaskModal } from "@/src/components/dashboard/quick-modals";
import { TaskDetailDrawer } from "@/src/components/dashboard/task-detail-drawer";
import TaskTable from "@/src/components/dashboard/task-table";
import {
  WorkspaceAuthPrompt,
  WorkspaceErrorBanner,
  WorkspaceSkeleton,
} from "@/src/components/dashboard/workspace-state";
import { useWorkspaceData } from "@/src/lib/use-workspace-data";

const CATEGORIES = ["All", "Frontend", "Backend", "Database", "Security", "Testing", "DevOps", "General"];

function TasksContent() {
  const searchParams = useSearchParams();
  const initialCategory = searchParams.get("category") ?? "All";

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

  const [scope, setScope] = useState<"assigned-to-me" | "assigned-by-me" | "all">("all");
  const [categoryFilter, setCategoryFilter] = useState<string>(initialCategory);
  const [createOpen, setCreateOpen] = useState(false);
  const [selectedTaskId, setSelectedTaskId] = useState<number | null>(null);

  const scopedTasks = useMemo(() => {
    return tasks.filter((t) => {
      if (scope === "assigned-to-me" && currentUser && t.assigned_to !== currentUser.id) {
        return false;
      }
      if (scope === "assigned-by-me" && currentUser && t.assigned_by !== currentUser.id) {
        return false;
      }
      if (
        categoryFilter !== "All" &&
        (t.category || "General").toLowerCase() !== categoryFilter.toLowerCase()
      ) {
        return false;
      }
      return true;
    });
  }, [tasks, scope, categoryFilter, currentUser]);

  const selectedTask = tasks.find((t) => t.id === selectedTaskId) ?? null;

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className="text-xl font-semibold tracking-tight text-zinc-900 dark:text-zinc-50">
            Tasks Workspace
          </h2>
          <p className="text-sm text-zinc-500 dark:text-zinc-400">
            Filter by assignment or module and click any row to inspect or edit full details.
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

          {/* Scope & Module Filter Strip */}
          <div className="flex flex-col gap-3 rounded-2xl border border-zinc-200/80 bg-white p-3.5 shadow-xs dark:border-zinc-800/80 dark:bg-zinc-900/80 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex flex-wrap gap-1 rounded-xl bg-zinc-100/80 p-1 dark:bg-zinc-950/70">
              {[
                { value: "all" as const, label: "All Tasks" },
                { value: "assigned-to-me" as const, label: "Assigned to Me" },
                { value: "assigned-by-me" as const, label: "Assigned by Me" },
              ].map((tab) => (
                <button
                  key={tab.value}
                  type="button"
                  onClick={() => setScope(tab.value)}
                  className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-all ${
                    scope === tab.value
                      ? "bg-white text-zinc-900 shadow-xs dark:bg-zinc-800 dark:text-zinc-50"
                      : "text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-200"
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap gap-1.5">
              {CATEGORIES.map((cat) => {
                const active = categoryFilter.toLowerCase() === cat.toLowerCase();
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setCategoryFilter(cat)}
                    className={`rounded-full px-2.5 py-1 text-[11px] font-medium transition-colors ${
                      active
                        ? "bg-indigo-600 text-white"
                        : "bg-zinc-100 text-zinc-600 hover:bg-zinc-200 dark:bg-zinc-800 dark:text-zinc-300 dark:hover:bg-zinc-700"
                    }`}
                  >
                    {cat}
                  </button>
                );
              })}
            </div>
          </div>

          <TaskTable
            tasks={scopedTasks}
            usersById={usersById}
            onStatusChange={handleStatusChange}
            onDeleteTask={handleDeleteTask}
            onSelectTask={(task) => setSelectedTaskId(task.id)}
          />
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

export default function TasksPage() {
  return (
    <Suspense fallback={<WorkspaceSkeleton />}>
      <TasksContent />
    </Suspense>
  );
}
