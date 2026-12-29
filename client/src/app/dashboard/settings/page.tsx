"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState, useSyncExternalStore } from "react";
import {
  clearAuthSession,
  getApiBaseUrl,
  getStoredUser,
  healthCheckRequest,
  subscribeAuth,
  type HealthResponse,
} from "@/src/lib/api";

export default function SettingsPage() {
  const router = useRouter();
  const currentUser = useSyncExternalStore(subscribeAuth, getStoredUser, () => null);
  const [health, setHealth] = useState<HealthResponse | null>(null);
  const [healthError, setHealthError] = useState<string | null>(null);
  const [checking, setChecking] = useState(true);

  const checkHealth = async () => {
    setChecking(true);
    setHealthError(null);
    try {
      const res = await healthCheckRequest();
      setHealth(res);
    } catch (err) {
      setHealth(null);
      setHealthError(err instanceof Error ? err.message : "Server unreachable.");
    } finally {
      setChecking(false);
    }
  };

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const res = await healthCheckRequest();
        if (active) setHealth(res);
      } catch (err) {
        if (active) setHealthError(err instanceof Error ? err.message : "Server unreachable.");
      } finally {
        if (active) setChecking(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div>
        <h2 className="text-xl font-semibold tracking-tight text-zinc-900 dark:text-zinc-50">
          Account & System Settings
        </h2>
        <p className="text-sm text-zinc-500 dark:text-zinc-400">
          Manage your profile session and verify live backend connectivity.
        </p>
      </div>

      {/* Profile Card */}
      <section className="rounded-2xl border border-zinc-200/80 bg-white p-6 shadow-xs dark:border-zinc-800/80 dark:bg-zinc-900/80">
        <h3 className="text-sm font-semibold text-zinc-900 dark:text-zinc-50">
          Active Profile
        </h3>
        {currentUser ? (
          <div className="mt-4 grid grid-cols-1 gap-4 text-xs sm:grid-cols-2">
            <div className="rounded-xl border border-zinc-100 bg-zinc-50/70 p-3.5 dark:border-zinc-800 dark:bg-zinc-950/60">
              <p className="text-zinc-400">Name</p>
              <p className="mt-1 text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                {currentUser.name}
              </p>
            </div>
            <div className="rounded-xl border border-zinc-100 bg-zinc-50/70 p-3.5 dark:border-zinc-800 dark:bg-zinc-950/60">
              <p className="text-zinc-400">Email</p>
              <p className="mt-1 text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                {currentUser.email}
              </p>
            </div>
            <div className="rounded-xl border border-zinc-100 bg-zinc-50/70 p-3.5 dark:border-zinc-800 dark:bg-zinc-950/60">
              <p className="text-zinc-400">Role</p>
              <p className="mt-1 text-sm font-semibold capitalize text-zinc-900 dark:text-zinc-100">
                {currentUser.role}
              </p>
            </div>
            <div className="rounded-xl border border-zinc-100 bg-zinc-50/70 p-3.5 dark:border-zinc-800 dark:bg-zinc-950/60">
              <p className="text-zinc-400">User ID / Manager ID</p>
              <p className="mt-1 font-mono text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                #{currentUser.id} / {currentUser.manager_id ?? "None"}
              </p>
            </div>
          </div>
        ) : (
          <p className="mt-2 text-xs text-zinc-500">Not signed in currently.</p>
        )}

        <div className="mt-5 flex justify-end">
          <button
            type="button"
            onClick={() => {
              clearAuthSession();
              router.push("/auth/login");
            }}
            className="h-9 rounded-xl border border-rose-200 px-4 text-xs font-semibold text-rose-600 hover:bg-rose-50 dark:border-rose-500/30 dark:text-rose-400 dark:hover:bg-rose-500/10"
          >
            {currentUser ? "Sign out" : "Go to Sign in"}
          </button>
        </div>
      </section>

      {/* Server Health Card */}
      <section className="rounded-2xl border border-zinc-200/80 bg-white p-6 shadow-xs dark:border-zinc-800/80 dark:bg-zinc-900/80">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-sm font-semibold text-zinc-900 dark:text-zinc-50">
              Backend Connection
            </h3>
            <p className="text-xs text-zinc-400">API URL: {getApiBaseUrl()}</p>
          </div>
          <button
            type="button"
            onClick={() => void checkHealth()}
            disabled={checking}
            className="h-8 rounded-xl border border-zinc-200 px-3 text-xs font-medium text-zinc-700 hover:bg-zinc-50 dark:border-zinc-800 dark:text-zinc-200 dark:hover:bg-zinc-800"
          >
            {checking ? "Checking..." : "Test Connection"}
          </button>
        </div>

        <div className="mt-4">
          {health ? (
            <div className="inline-flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2 text-xs font-medium text-emerald-700 dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-300">
              <span className="h-2 w-2 rounded-full bg-emerald-500" />
              Connected · Database: {health.database} ({health.dialect})
            </div>
          ) : healthError ? (
            <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2 text-xs font-medium text-rose-700 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-300">
              {healthError}
            </div>
          ) : null}
        </div>
      </section>
    </div>
  );
}
