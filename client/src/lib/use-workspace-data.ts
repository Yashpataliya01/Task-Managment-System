"use client";

import { useCallback, useEffect, useMemo, useState, useSyncExternalStore } from "react";
import {
  ApiError,
  clearAuthSession,
  deleteTaskRequest,
  getCurrentUserRequest,
  getStoredToken,
  getStoredUser,
  getTasksRequest,
  getUsersRequest,
  subscribeAuth,
  updateTaskRequest,
  updateTaskStatusRequest,
  type ApiTask,
  type AuthUser,
  type TaskStatus,
  type UpdateTaskPayload,
} from "@/src/lib/api";

export function useWorkspaceData() {
  const storedUser = useSyncExternalStore(subscribeAuth, getStoredUser, () => null);
  const [tasks, setTasks] = useState<ApiTask[]>([]);
  const [users, setUsers] = useState<AuthUser[]>([]);
  const [currentUser, setCurrentUser] = useState<AuthUser | null>(storedUser);
  const [loading, setLoading] = useState(true);
  const [authRequired, setAuthRequired] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    const token = getStoredToken();
    if (!token) {
      setAuthRequired(true);
      setLoading(false);
      return;
    }

    setError(null);
    setAuthRequired(false);
    try {
      const [fetchedTasks, fetchedUsers, me] = await Promise.all([
        getTasksRequest(),
        getUsersRequest(),
        getCurrentUserRequest(),
      ]);
      setTasks(fetchedTasks);
      setUsers(fetchedUsers);
      setCurrentUser(me);
      window.dispatchEvent(
        new CustomEvent("tms:tasks-sync", {
          detail: { tasks: fetchedTasks, userId: me.id },
        }),
      );
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        clearAuthSession();
        setAuthRequired(true);
      } else {
        setError(err instanceof Error ? err.message : "Failed to load workspace data.");
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    (async () => {
      if (active) await loadData();
    })();
    return () => {
      active = false;
    };
  }, [loadData]);

  useEffect(() => {
    const onHeaderTaskCreated = (e: Event) => {
      const created = (e as CustomEvent<ApiTask>).detail;
      if (created) setTasks((prev) => [created, ...prev]);
    };
    window.addEventListener("tms:task-created", onHeaderTaskCreated);
    return () => window.removeEventListener("tms:task-created", onHeaderTaskCreated);
  }, []);

  const usersById = useMemo(
    () => Object.fromEntries(users.map((u) => [u.id, u])) as Record<number, AuthUser>,
    [users],
  );

  const handleStatusChange = useCallback(
    async (taskId: number, nextStatus: TaskStatus) => {
      const previous = tasks;
      setTasks((prev) =>
        prev.map((task) => (task.id === taskId ? { ...task, status: nextStatus } : task)),
      );
      try {
        const updated = await updateTaskStatusRequest(taskId, nextStatus);
        setTasks((prev) => prev.map((task) => (task.id === taskId ? updated : task)));
      } catch (err) {
        setTasks(previous);
        setError(err instanceof Error ? err.message : "Failed to update task status.");
      }
    },
    [tasks],
  );

  const handleUpdateTask = useCallback(
    async (taskId: number, payload: UpdateTaskPayload) => {
      const updated = await updateTaskRequest(taskId, payload);
      setTasks((prev) => prev.map((task) => (task.id === taskId ? updated : task)));
      return updated;
    },
    [],
  );

  const handleDeleteTask = useCallback(
    async (taskId: number) => {
      const previous = tasks;
      setTasks((prev) => prev.filter((task) => task.id !== taskId));
      try {
        await deleteTaskRequest(taskId);
      } catch (err) {
        setTasks(previous);
        setError(err instanceof Error ? err.message : "Failed to delete task.");
      }
    },
    [tasks],
  );

  const reload = useCallback(() => {
    setLoading(true);
    void loadData();
  }, [loadData]);

  return {
    tasks,
    setTasks,
    users,
    setUsers,
    usersById,
    currentUser: currentUser ?? storedUser,
    loading,
    authRequired,
    error,
    setError,
    reload,
    handleStatusChange,
    handleUpdateTask,
    handleDeleteTask,
  };
}
