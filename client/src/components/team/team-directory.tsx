"use client";

import { memo, useMemo, useState } from "react";
import {
  STATUS_META,
  type DashboardTask,
  type TaskStatus,
} from "@/src/components/dashboard/task-data";
import type { AuthUser } from "@/src/lib/api";

interface TeamDirectoryProps {
  users: AuthUser[];
  tasks: DashboardTask[];
  currentUser: AuthUser | null;
  onAssignTask: (assigneeId: number) => void;
  onStatusChange: (taskId: number, status: TaskStatus) => void;
  onDeleteTask: (taskId: number) => void;
}

const ROLE_BADGES: Record<string, string> = {
  admin:
    "bg-violet-50 text-violet-700 dark:bg-violet-500/15 dark:text-violet-300",
  manager:
    "bg-indigo-50 text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-300",
  employee:
    "bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300",
};

function getInitials(name: string): string {
  return name
    .split(" ")
    .map((p) => p[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
}

function formatDueDate(iso: string): string {
  const dt = new Date(iso);
  if (Number.isNaN(dt.getTime())) return iso;
  return dt.toLocaleDateString(undefined, { month: "short", day: "numeric" });
}

export const TeamDirectory = memo(function TeamDirectory({
  users,
  tasks,
  currentUser,
  onAssignTask,
  onStatusChange,
  onDeleteTask,
}: TeamDirectoryProps) {
  const [scope, setScope] = useState<"my-team" | "all">("all");
  const [roleFilter, setRoleFilter] = useState<string>("all");
  const [search, setSearch] = useState("");
  const [selectedUserId, setSelectedUserId] = useState<number | null>(null);
  const [taskView, setTaskView] = useState<"assigned-by-me" | "all">("all");

  const usersById = useMemo(
    () =>
      Object.fromEntries(users.map((u) => [u.id, u])) as Record<
        number,
        AuthUser
      >,
    [users],
  );

  // Group tasks per assignee once for O(1) card stats
  const tasksByAssignee = useMemo(() => {
    const map: Record<number, DashboardTask[]> = {};
    for (const task of tasks) {
      if (!map[task.assigned_to]) map[task.assigned_to] = [];
      map[task.assigned_to].push(task);
    }
    return map;
  }, [tasks]);

  const summary = useMemo(() => {
    const directReports = currentUser
      ? users.filter((u) => u.manager_id === currentUser.id).length
      : 0;
    const assignedByMe = currentUser
      ? tasks.filter((t) => t.assigned_by === currentUser.id)
      : [];
    const completedByMe = assignedByMe.filter(
      (t) => t.status === "completed",
    ).length;

    return [
      {
        label: "Total Members",
        value: users.length,
        meta: "Active workspace users",
      },
      {
        label: "My Direct Reports",
        value: directReports,
        meta: "Reporting to you",
      },
      {
        label: "Tasks Assigned by Me",
        value: assignedByMe.length,
        meta: "Delegated across team",
      },
      {
        label: "Delegated Completed",
        value: completedByMe,
        meta:
          assignedByMe.length > 0
            ? `${Math.round((completedByMe / assignedByMe.length) * 100)}% completion rate`
            : "No delegated tasks yet",
      },
    ];
  }, [users, tasks, currentUser]);

  const filteredUsers = useMemo(() => {
    const q = search.trim().toLowerCase();
    return users.filter((user) => {
      if (
        scope === "my-team" &&
        currentUser &&
        user.manager_id !== currentUser.id
      ) {
        return false;
      }
      if (roleFilter !== "all" && user.role.toLowerCase() !== roleFilter) {
        return false;
      }
      if (
        q &&
        !user.name.toLowerCase().includes(q) &&
        !user.email.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [users, scope, roleFilter, search, currentUser]);

  const activeMember = useMemo(() => {
    if (selectedUserId !== null) {
      const found = filteredUsers.find((u) => u.id === selectedUserId);
      if (found) return found;
    }
    return filteredUsers[0] ?? null;
  }, [filteredUsers, selectedUserId]);

  const activeMemberTasks = useMemo(() => {
    if (!activeMember) return [];
    const memberTasks = tasksByAssignee[activeMember.id] ?? [];
    if (taskView === "assigned-by-me" && currentUser) {
      return memberTasks.filter((t) => t.assigned_by === currentUser.id);
    }
    return memberTasks;
  }, [activeMember, tasksByAssignee, taskView, currentUser]);

  return (
    <div className="space-y-6">
      {/* Team Summary Strip */}
      <section
        aria-label="Team summary"
        className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4"
      >
        {summary.map((item) => (
          <article
            key={item.label}
            className="rounded-2xl border border-zinc-200/80 bg-white p-5 shadow-xs dark:border-zinc-800/80 dark:bg-zinc-900/80"
          >
            <p className="text-xs font-medium text-zinc-500 dark:text-zinc-400">
              {item.label}
            </p>
            <p className="mt-1.5 text-2xl font-semibold tracking-tight text-zinc-900 dark:text-zinc-50">
              {item.value}
            </p>
            <p className="mt-1 text-xs text-zinc-400 dark:text-zinc-500">
              {item.meta}
            </p>
          </article>
        ))}
      </section>

      {/* Filter Bar */}
      <div className="flex flex-col gap-3 rounded-2xl border border-zinc-200/80 bg-white p-3.5 shadow-xs dark:border-zinc-800/80 dark:bg-zinc-900/80 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex rounded-xl bg-zinc-100/80 p-1 dark:bg-zinc-950/70">
            {[
              { value: "all" as const, label: "All Members" },
              { value: "my-team" as const, label: "My Direct Reports" },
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

          <select
            value={roleFilter}
            onChange={(e) => setRoleFilter(e.target.value)}
            aria-label="Filter by role"
            className="h-8 rounded-xl border border-zinc-200/80 bg-zinc-50/70 px-2.5 text-xs text-zinc-700 focus:border-indigo-500 focus:outline-none dark:border-zinc-800 dark:bg-zinc-950/60 dark:text-zinc-300"
          >
            <option value="all">All Roles</option>
            <option value="employee">Employee</option>
            <option value="manager">Manager</option>
            <option value="admin">Admin</option>
          </select>
        </div>

        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search team by name or email..."
          aria-label="Search team members"
          className="h-8 w-full rounded-xl border border-zinc-200/80 bg-zinc-50/70 px-3 text-xs text-zinc-900 placeholder:text-zinc-400 focus:border-indigo-500 focus:bg-white focus:outline-none dark:border-zinc-800 dark:bg-zinc-950/60 dark:text-zinc-100 sm:w-64"
        />
      </div>

      {/* Master-Detail Grid */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* Team Members List */}
        <div className="space-y-3 lg:col-span-7">
          {filteredUsers.length === 0 ? (
            <div className="rounded-2xl border border-zinc-200/80 bg-white p-10 text-center text-xs text-zinc-400 dark:border-zinc-800/80 dark:bg-zinc-900/80">
              {scope === "my-team"
                ? "No direct reports match your filter. Add an employee with your User ID as their Manager ID."
                : "No team members match your filter."}
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {filteredUsers.map((member) => {
                const memberTasks = tasksByAssignee[member.id] ?? [];
                const completedCount = memberTasks.filter(
                  (t) => t.status === "completed",
                ).length;
                const progress = memberTasks.length
                  ? Math.round((completedCount / memberTasks.length) * 100)
                  : 0;
                const isSelected = activeMember?.id === member.id;
                const managerName =
                  member.manager_id !== null
                    ? usersById[member.manager_id]?.name
                    : null;

                return (
                  <article
                    key={member.id}
                    onClick={() => setSelectedUserId(member.id)}
                    className={`cursor-pointer rounded-2xl border p-4 transition-all ${
                      isSelected
                        ? "border-indigo-500/70 bg-white shadow-md shadow-indigo-500/10 ring-1 ring-indigo-500/30 dark:border-indigo-500/50 dark:bg-zinc-900"
                        : "border-zinc-200/80 bg-white hover:border-zinc-300 hover:shadow-sm dark:border-zinc-800/80 dark:bg-zinc-900/80 dark:hover:border-zinc-700"
                    }`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex min-w-0 items-center gap-3">
                        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-tr from-indigo-500 to-violet-500 text-xs font-semibold text-white">
                          {getInitials(member.name)}
                        </span>
                        <div className="min-w-0">
                          <p className="truncate text-sm font-semibold text-zinc-900 dark:text-zinc-50">
                            {member.name}
                          </p>
                          <p className="truncate text-xs text-zinc-400">
                            {member.email}
                          </p>
                        </div>
                      </div>
                      <span
                        className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-semibold capitalize ${
                          ROLE_BADGES[member.role.toLowerCase()] ??
                          "bg-zinc-100 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300"
                        }`}
                      >
                        {member.role}
                      </span>
                    </div>

                    <div className="mt-3 flex items-center justify-between text-[11px] text-zinc-500 dark:text-zinc-400">
                      <span>
                        ID #{member.id}
                        {member.manager_id
                          ? ` · Reports to ${managerName ?? `#${member.manager_id}`}`
                          : ""}
                      </span>
                      <span className="font-medium text-zinc-700 dark:text-zinc-300">
                        {memberTasks.length}{" "}
                        {memberTasks.length === 1 ? "task" : "tasks"}
                      </span>
                    </div>

                    {/* Progress Bar */}
                    <div className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-zinc-100 dark:bg-zinc-800">
                      <div
                        style={{ width: `${progress}%` }}
                        className="h-full rounded-full bg-indigo-500 transition-all duration-300"
                      />
                    </div>

                    <div className="mt-3 flex items-center justify-between">
                      <span className="text-[11px] text-zinc-400">
                        {completedCount}/{memberTasks.length} completed
                      </span>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setSelectedUserId(member.id);
                          onAssignTask(member.id);
                        }}
                        className="rounded-lg bg-indigo-50 px-2.5 py-1 text-[11px] font-semibold text-indigo-600 transition-colors hover:bg-indigo-100 dark:bg-indigo-500/15 dark:text-indigo-300 dark:hover:bg-indigo-500/25"
                      >
                        + Assign Task
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>

        {/* Selected Employee Assigned Tasks Panel */}
        <aside className="lg:col-span-5">
          <div className="sticky top-20 rounded-2xl border border-zinc-200/80 bg-white shadow-xs dark:border-zinc-800/80 dark:bg-zinc-900/80">
            {activeMember ? (
              <>
                <div className="border-b border-zinc-100 p-5 dark:border-zinc-800/80">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex min-w-0 items-center gap-3">
                      <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gradient-to-tr from-indigo-500 to-violet-500 text-sm font-semibold text-white">
                        {getInitials(activeMember.name)}
                      </span>
                      <div className="min-w-0">
                        <h3 className="truncate text-base font-semibold text-zinc-900 dark:text-zinc-50">
                          {activeMember.name}
                        </h3>
                        <p className="truncate text-xs text-zinc-500 dark:text-zinc-400">
                          {activeMember.email} ·{" "}
                          <span className="capitalize">
                            {activeMember.role}
                          </span>
                        </p>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => onAssignTask(activeMember.id)}
                      className="shrink-0 rounded-xl bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white shadow-xs hover:bg-indigo-500"
                    >
                      + Assign
                    </button>
                  </div>

                  {/* Assigned by me vs All tasks toggle */}
                  <div className="mt-4 flex rounded-xl bg-zinc-100/80 p-1 dark:bg-zinc-950/70">
                    {[
                      { value: "all" as const, label: "All Assigned Tasks" },
                      {
                        value: "assigned-by-me" as const,
                        label: "Assigned by Me",
                      },
                    ].map((tab) => (
                      <button
                        key={tab.value}
                        type="button"
                        onClick={() => setTaskView(tab.value)}
                        className={`flex-1 rounded-lg py-1.5 text-xs font-medium transition-all ${
                          taskView === tab.value
                            ? "bg-white text-zinc-900 shadow-xs dark:bg-zinc-800 dark:text-zinc-50"
                            : "text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-200"
                        }`}
                      >
                        {tab.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="max-h-[460px] divide-y divide-zinc-100 overflow-y-auto dark:divide-zinc-800/70">
                  {activeMemberTasks.length === 0 ? (
                    <div className="p-8 text-center">
                      <p className="text-xs text-zinc-400">
                        {taskView === "assigned-by-me"
                          ? `You haven't assigned any tasks to ${activeMember.name} yet.`
                          : `No tasks assigned to ${activeMember.name} yet.`}
                      </p>
                      <button
                        type="button"
                        onClick={() => onAssignTask(activeMember.id)}
                        className="mt-3 rounded-xl border border-zinc-200 px-3 py-1.5 text-xs font-semibold text-zinc-700 hover:bg-zinc-50 dark:border-zinc-800 dark:text-zinc-200 dark:hover:bg-zinc-800"
                      >
                        Assign first task
                      </button>
                    </div>
                  ) : (
                    activeMemberTasks.map((task) => {
                      const statusMeta = STATUS_META[task.status];
                      const assigner =
                        usersById[task.assigned_by]?.name ??
                        `User #${task.assigned_by}`;

                      return (
                        <div
                          key={task.id}
                          className="space-y-2 p-4 transition-colors hover:bg-zinc-50/70 dark:hover:bg-zinc-800/30"
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0">
                              <div className="flex flex-wrap items-center gap-1.5">
                                <p className="text-sm font-medium text-zinc-900 dark:text-zinc-100">
                                  {task.title}
                                </p>
                                <span className="rounded bg-zinc-100 px-1.5 py-0.5 text-[10px] font-medium text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300">
                                  {task.category || "General"}
                                </span>
                                <span className="rounded bg-amber-50 px-1.5 py-0.5 text-[10px] font-semibold capitalize text-amber-700 dark:bg-amber-500/15 dark:text-amber-300">
                                  {task.priority || "medium"} · ~{task.estimated_hours ?? 4}h
                                </span>
                              </div>
                              <p className="mt-0.5 line-clamp-2 text-xs text-zinc-500 dark:text-zinc-400">
                                {task.description}
                              </p>
                              {task.acceptance_criteria && (
                                <p className="mt-1 line-clamp-1 text-[11px] text-indigo-600/80 dark:text-indigo-400/80">
                                  DoD: {task.acceptance_criteria}
                                </p>
                              )}
                            </div>
                            <button
                              type="button"
                              onClick={() =>
                                onStatusChange(task.id, statusMeta.next)
                              }
                              title={`Click to move to ${STATUS_META[statusMeta.next].label}`}
                              className={`shrink-0 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ring-1 ring-inset transition-transform active:scale-95 ${statusMeta.pill}`}
                            >
                              {statusMeta.label}
                            </button>
                          </div>

                          <div className="flex items-center justify-between text-[11px] text-zinc-400">
                            <span>
                              Assigned by {assigner} · Due{" "}
                              {formatDueDate(task.due_date)}
                            </span>
                            <button
                              type="button"
                              onClick={() => onDeleteTask(task.id)}
                              className="font-medium text-zinc-400 hover:text-rose-600 dark:hover:text-rose-400"
                            >
                              Delete
                            </button>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              </>
            ) : (
              <div className="p-8 text-center text-xs text-zinc-400">
                Select a team member to inspect their assigned tasks.
              </div>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
});

export default TeamDirectory;
