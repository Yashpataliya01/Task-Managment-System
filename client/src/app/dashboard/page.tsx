"use client";

import Link from "next/link";
import { useState } from "react";
import { AddEmployeeModal, AddTaskModal } from "@/src/components/dashboard/quick-modals";
import StatsCards from "@/src/components/dashboard/stats-cards";
import TaskCharts from "@/src/components/dashboard/task-charts";
import { TaskDetailDrawer } from "@/src/components/dashboard/task-detail-drawer";
import TaskTable from "@/src/components/dashboard/task-table";
import {
  WorkspaceAuthPrompt,
  WorkspaceErrorBanner,
  WorkspaceSkeleton,
} from "@/src/components/dashboard/workspace-state";
import { useWorkspaceData } from "@/src/lib/use-workspace-data";

export default function DashboardHomePage() {
  const {
    tasks,
    setTasks,
    users,
    setUsers,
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

  const [activeModal, setActiveModal] = useState<"task" | "employee" | null>(null);
  const [selectedTaskId, setSelectedTaskId] = useState<number | null>(null);
  const selectedTask = tasks.find((t) => t.id === selectedTaskId) ?? null;

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className="text-xl font-semibold tracking-tight text-zinc-900 dark:text-zinc-50">
            Workspace Overview
          </h2>
          <p className="text-sm text-zinc-500 dark:text-zinc-400">
            Track team progress, schedule velocity, and click any task to view or edit full details.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Link
            href="/dashboard/ai"
            className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-indigo-200 bg-indigo-50/70 px-3.5 text-xs font-semibold text-indigo-700 transition-colors hover:bg-indigo-100 dark:border-indigo-500/30 dark:bg-indigo-500/15 dark:text-indigo-300"
          >
            AI PDF Tasks
          </Link>
          <button
            type="button"
            onClick={() => setActiveModal("employee")}
            className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-zinc-200 bg-white px-3.5 text-xs font-semibold text-zinc-700 shadow-xs transition-all hover:bg-zinc-50 active:scale-[0.98] dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-200 dark:hover:bg-zinc-800"
          >
            Add Employee
          </button>
          <button
            type="button"
            onClick={() => setActiveModal("task")}
            className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 text-xs font-semibold text-white shadow-sm shadow-indigo-600/20 transition-all hover:bg-indigo-500 active:scale-[0.98]"
          >
            Add Task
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
          <StatsCards tasks={tasks} />
          <TaskCharts tasks={tasks} />
          <TaskTable
            tasks={tasks}
            usersById={usersById}
            onStatusChange={handleStatusChange}
            onDeleteTask={handleDeleteTask}
            onSelectTask={(task) => setSelectedTaskId(task.id)}
          />
        </>
      )}

      {activeModal === "task" && (
        <AddTaskModal
          users={users}
          currentUser={currentUser}
          onClose={() => setActiveModal(null)}
          onTaskCreated={(created) => setTasks((prev) => [created, ...prev])}
        />
      )}
      {activeModal === "employee" && (
        <AddEmployeeModal
          defaultManagerId={currentUser?.id ?? 1}
          onClose={() => setActiveModal(null)}
          onEmployeeCreated={(user) => setUsers((prev) => [...prev, user])}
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
