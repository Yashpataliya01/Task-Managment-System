"use client";

import { useState } from "react";
import { AddEmployeeModal, AddTaskModal } from "@/src/components/dashboard/quick-modals";
import {
  WorkspaceAuthPrompt,
  WorkspaceErrorBanner,
  WorkspaceSkeleton,
} from "@/src/components/dashboard/workspace-state";
import TeamDirectory from "@/src/components/team/team-directory";
import { useWorkspaceData } from "@/src/lib/use-workspace-data";

export default function TeamPage() {
  const {
    tasks,
    setTasks,
    users,
    setUsers,
    currentUser,
    loading,
    authRequired,
    error,
    reload,
    handleStatusChange,
    handleDeleteTask,
  } = useWorkspaceData();

  const [taskModalAssignee, setTaskModalAssignee] = useState<number | null>(null);
  const [employeeModalOpen, setEmployeeModalOpen] = useState(false);

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className="text-xl font-semibold tracking-tight text-zinc-900 dark:text-zinc-50">
            Team & Employees
          </h2>
          <p className="text-sm text-zinc-500 dark:text-zinc-400">
            See your team members, track their workload, and manage tasks you assigned to them.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => setEmployeeModalOpen(true)}
            className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-zinc-200 bg-white px-3.5 text-xs font-semibold text-zinc-700 shadow-xs transition-all hover:bg-zinc-50 active:scale-[0.98] dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-200 dark:hover:bg-zinc-800"
          >
            Add Employee
          </button>
          <button
            type="button"
            onClick={() => setTaskModalAssignee(users[0]?.id ?? currentUser?.id ?? 1)}
            className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 text-xs font-semibold text-white shadow-sm shadow-indigo-600/20 transition-all hover:bg-indigo-500 active:scale-[0.98]"
          >
            Assign Task
          </button>
        </div>
      </div>

      {authRequired ? (
        <WorkspaceAuthPrompt
          title="Sign in to view your team"
          subtitle="Sign in with your account to view employees and tasks assigned to them."
        />
      ) : loading ? (
        <WorkspaceSkeleton />
      ) : (
        <>
          {error && <WorkspaceErrorBanner error={error} onRetry={reload} />}
          <TeamDirectory
            users={users}
            tasks={tasks}
            currentUser={currentUser}
            onAssignTask={(assigneeId) => setTaskModalAssignee(assigneeId)}
            onStatusChange={handleStatusChange}
            onDeleteTask={handleDeleteTask}
          />
        </>
      )}

      {taskModalAssignee !== null && (
        <AddTaskModal
          users={users}
          currentUser={currentUser}
          defaultAssigneeId={taskModalAssignee}
          onClose={() => setTaskModalAssignee(null)}
          onTaskCreated={(created) => setTasks((prev) => [created, ...prev])}
        />
      )}

      {employeeModalOpen && (
        <AddEmployeeModal
          defaultManagerId={currentUser?.id ?? 1}
          onClose={() => setEmployeeModalOpen(false)}
          onEmployeeCreated={(user) => setUsers((prev) => [...prev, user])}
        />
      )}
    </div>
  );
}
