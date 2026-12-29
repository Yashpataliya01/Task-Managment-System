"use client";

import Link from "next/link";
import { useCallback, useEffect, useState, useSyncExternalStore } from "react";
import AIChatAssistant from "@/src/components/ai/ai-chat-assistant";
import {
  ApiError,
  clearAuthSession,
  getCurrentUserRequest,
  getStoredToken,
  getStoredUser,
  getUsersRequest,
  subscribeAuth,
  type AuthUser,
} from "@/src/lib/api";

export default function AIAssistantPage() {
  const storedUser = useSyncExternalStore(subscribeAuth, getStoredUser, () => null);
  const [users, setUsers] = useState<AuthUser[]>([]);
  const [currentUser, setCurrentUser] = useState<AuthUser | null>(storedUser);
  const [loading, setLoading] = useState(true);
  const [authRequired, setAuthRequired] = useState(false);

  const loadContext = useCallback(async () => {
    const token = getStoredToken();
    if (!token) {
      setAuthRequired(true);
      setLoading(false);
      return;
    }

    setAuthRequired(false);
    try {
      const [fetchedUsers, me] = await Promise.all([
        getUsersRequest(),
        getCurrentUserRequest(),
      ]);
      setUsers(fetchedUsers);
      setCurrentUser(me);
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        clearAuthSession();
        setAuthRequired(true);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    (async () => {
      if (active) await loadContext();
    })();
    return () => {
      active = false;
    };
  }, [loadContext]);

  return (
    <div className="mx-auto max-w-6xl space-y-4">
      {authRequired ? (
        <div className="rounded-2xl border border-zinc-200/80 bg-white p-8 text-center shadow-xs dark:border-zinc-800/80 dark:bg-zinc-900/80">
          <h2 className="text-base font-semibold text-zinc-900 dark:text-zinc-50">
            Sign in to use AI Task Assistant
          </h2>
          <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">
            Authentication is required to analyze PDFs and create workspace tasks.
          </p>
          <div className="mt-5 flex justify-center gap-3">
            <Link
              href="/auth/login"
              className="inline-flex h-9 items-center rounded-xl bg-indigo-600 px-4 text-xs font-semibold text-white hover:bg-indigo-500"
            >
              Sign in
            </Link>
            <Link
              href="/auth/register"
              className="inline-flex h-9 items-center rounded-xl border border-zinc-200 px-4 text-xs font-semibold text-zinc-700 hover:bg-zinc-50 dark:border-zinc-800 dark:text-zinc-200 dark:hover:bg-zinc-800"
            >
              Create account
            </Link>
          </div>
        </div>
      ) : loading ? (
        <div className="h-[540px] animate-pulse rounded-2xl border border-zinc-200/70 bg-white dark:border-zinc-800/70 dark:bg-zinc-900/70" />
      ) : (
        <AIChatAssistant users={users} currentUser={currentUser ?? storedUser} />
      )}
    </div>
  );
}
