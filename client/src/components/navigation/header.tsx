"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { memo, useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import {
  clearAuthSession,
  createTaskRequest,
  getStoredUser,
  subscribeAuth,
} from "@/src/lib/api";

export interface HeaderProps {
  onMenuClick?: () => void;
  onNewTask?: (task: {
    title: string;
    priority: "Low" | "Medium" | "High";
  }) => void;
  searchQuery?: string;
  onSearchChange?: (value: string) => void;
}

const ROUTE_TITLES: Record<string, string> = {
  "/dashboard": "Overview",
  "/dashboard/team": "Team & Employees",
  "/dashboard/ai": "AI Assistant",
  "/dashboard/tasks": "My Tasks",
  "/dashboard/board": "Board",
  "/dashboard/calendar": "Calendar",
  "/dashboard/analytics": "Analytics",
  "/dashboard/settings": "Settings",
};

const QUICK_ITEMS = [
  { label: "Overview", meta: "Dashboard", href: "/dashboard" },
  { label: "Team & Employees", meta: "Directory", href: "/dashboard/team" },
  { label: "AI Assistant", meta: "PDF to Tasks", href: "/dashboard/ai" },
  { label: "My Tasks", meta: "List View", href: "/dashboard/tasks" },
  { label: "Kanban Board", meta: "Board View", href: "/dashboard/board" },
  { label: "Schedule Calendar", meta: "Monthly View", href: "/dashboard/calendar" },
  { label: "Analytics", meta: "Metrics", href: "/dashboard/analytics" },
  { label: "Settings", meta: "Account & API", href: "/dashboard/settings" },
];

const INITIAL_NOTIFICATIONS = [
  { id: 1, title: "Sprint review starts in 30m", time: "5m ago", unread: true },
  {
    id: 2,
    title: "Alex assigned 'API Auth' to you",
    time: "1h ago",
    unread: true,
  },
  {
    id: 3,
    title: "Website Redesign reached 80%",
    time: "3h ago",
    unread: false,
  },
];

const ICON_PATHS = {
  menu: "M4 6h16M4 12h16M4 18h16",
  search: "M21 21l-4.35-4.35M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14z",
  plus: "M12 5v14M5 12h14",
  bell: "M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9M13.73 21a2 2 0 0 1-3.46 0",
  close: "M18 6 6 18M6 6l12 12",
  check: "M20 6 9 17l-5-5",
};

const Icon = memo(function Icon({
  name,
  className = "h-4 w-4",
}: {
  name: keyof typeof ICON_PATHS;
  className?: string;
}) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.75}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={`shrink-0 ${className}`}
    >
      <path d={ICON_PATHS[name]} />
    </svg>
  );
});

export function Header({
  onMenuClick,
  onNewTask,
  searchQuery,
  onSearchChange,
}: HeaderProps) {
  const pathname = usePathname();
  const router = useRouter();

  const [internalQuery, setInternalQuery] = useState("");
  const [searchFocused, setSearchFocused] = useState(false);
  const [openMenu, setOpenMenu] = useState<"notif" | "user" | "task" | null>(
    null,
  );
  const [notifications, setNotifications] = useState(INITIAL_NOTIFICATIONS);
  const [taskTitle, setTaskTitle] = useState("");
  const [taskError, setTaskError] = useState<string | null>(null);
  const [creatingTask, setCreatingTask] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const currentUser = useSyncExternalStore(subscribeAuth, getStoredUser, () => null);
  const initials = useMemo(() => {
    if (!currentUser?.name) return "GU";
    return currentUser.name
      .split(" ")
      .map((p) => p[0])
      .join("")
      .slice(0, 2)
      .toUpperCase();
  }, [currentUser]);

  const containerRef = useRef<HTMLDivElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);

  const query = searchQuery ?? internalQuery;
  const pageTitle = useMemo(
    () => ROUTE_TITLES[pathname] ?? "Workspace",
    [pathname],
  );
  const unreadCount = useMemo(
    () => notifications.filter((n) => n.unread).length,
    [notifications],
  );

  const filteredQuickItems = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return [];
    return QUICK_ITEMS.filter((item) => item.label.toLowerCase().includes(q));
  }, [query]);

  const handleQuery = useCallback(
    (value: string) => {
      if (onSearchChange) onSearchChange(value);
      else setInternalQuery(value);
    },
    [onSearchChange],
  );

  const handleMenuToggle = useCallback(() => {
    if (onMenuClick) onMenuClick();
    else window.dispatchEvent(new CustomEvent("tms:toggle-sidebar"));
  }, [onMenuClick]);

  // Keyboard shortcuts (Cmd/Ctrl+K to focus search, Esc to close menus) + outside click
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        searchRef.current?.focus();
        setSearchFocused(true);
      } else if (e.key === "Escape") {
        setOpenMenu(null);
        setSearchFocused(false);
        searchRef.current?.blur();
      }
    };
    const onMouseDown = (e: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setOpenMenu(null);
        setSearchFocused(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    document.addEventListener("mousedown", onMouseDown);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      document.removeEventListener("mousedown", onMouseDown);
    };
  }, []);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 2400);
    return () => clearTimeout(t);
  }, [toast]);

  const handleCreateTask = async (e: React.FormEvent) => {
    e.preventDefault();
    const title = taskTitle.trim();
    if (!title) return;

    if (onNewTask) {
      onNewTask({ title, priority: "Medium" });
      setTaskTitle("");
      setOpenMenu(null);
      setToast(`Created "${title}"`);
      return;
    }

    if (!currentUser) {
      setTaskError("Please sign in first.");
      return;
    }

    setTaskError(null);
    setCreatingTask(true);
    try {
      const tomorrow = new Date();
      tomorrow.setDate(tomorrow.getDate() + 1);
      const created = await createTaskRequest({
        title,
        description: "Quick task created from header.",
        assigned_by: currentUser.id,
        assigned_to: currentUser.id,
        status: "pending",
        due_date: tomorrow.toISOString(),
      });
      window.dispatchEvent(new CustomEvent("tms:task-created", { detail: created }));
      setTaskTitle("");
      setOpenMenu(null);
      setToast(`Created "${created.title}"`);
    } catch (err) {
      setTaskError(err instanceof Error ? err.message : "Failed to create task.");
    } finally {
      setCreatingTask(false);
    }
  };

  return (
    <header
      ref={containerRef}
      className="sticky top-0 z-20 flex h-16 items-center justify-between gap-3 border-b border-zinc-200/80 bg-white/85 px-4 backdrop-blur-md dark:border-zinc-800/80 dark:bg-zinc-950/85 sm:px-6"
    >
      {/* Left: Mobile toggle + Breadcrumb */}
      <div className="flex min-w-0 items-center gap-3">
        <button
          type="button"
          onClick={handleMenuToggle}
          aria-label="Open navigation menu"
          className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-zinc-200/80 text-zinc-600 transition-colors hover:bg-zinc-100 hover:text-zinc-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 dark:border-zinc-800 dark:text-zinc-300 dark:hover:bg-zinc-900 md:hidden"
        >
          <Icon name="menu" className="h-[18px] w-[18px]" />
        </button>

        <div className="flex min-w-0 items-center gap-2 text-sm">
          <span className="hidden text-zinc-400 dark:text-zinc-500 sm:inline">
            Dashboard
          </span>
          <span className="hidden text-zinc-300 dark:text-zinc-700 sm:inline">
            /
          </span>
          <h1 className="truncate font-semibold tracking-tight text-zinc-900 dark:text-zinc-50">
            {pageTitle}
          </h1>
        </div>
      </div>

      {/* Center: Fast Search */}
      <div className="relative hidden max-w-md flex-1 sm:block">
        <Icon
          name="search"
          className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400"
        />
        <input
          ref={searchRef}
          type="search"
          value={query}
          onFocus={() => setSearchFocused(true)}
          onChange={(e) => handleQuery(e.target.value)}
          placeholder="Search tasks or jump to..."
          aria-label="Search tasks"
          className="h-9 w-full rounded-xl border border-zinc-200/80 bg-zinc-50/80 pl-9 pr-14 text-sm text-zinc-900 placeholder:text-zinc-400 transition-all focus:border-indigo-500/60 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/15 dark:border-zinc-800 dark:bg-zinc-900/70 dark:text-zinc-100 dark:focus:bg-zinc-900"
        />
        {query ? (
          <button
            type="button"
            onClick={() => handleQuery("")}
            aria-label="Clear search"
            className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-0.5 text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200"
          >
            <Icon name="close" className="h-3.5 w-3.5" />
          </button>
        ) : (
          <kbd className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 rounded-md border border-zinc-200 bg-white px-1.5 py-0.5 font-mono text-[10px] text-zinc-400 dark:border-zinc-700 dark:bg-zinc-800">
            ⌘K
          </kbd>
        )}

        {searchFocused && filteredQuickItems.length > 0 && (
          <div className="absolute left-0 right-0 top-full mt-1.5 overflow-hidden rounded-xl border border-zinc-200 bg-white p-1.5 shadow-lg shadow-zinc-950/5 dark:border-zinc-800 dark:bg-zinc-900">
            {filteredQuickItems.map((item) => (
              <button
                key={item.label}
                type="button"
                onClick={() => {
                  setSearchFocused(false);
                  handleQuery("");
                  router.push(item.href);
                }}
                className="flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-sm text-zinc-700 transition-colors hover:bg-zinc-100 dark:text-zinc-200 dark:hover:bg-zinc-800"
              >
                <span className="truncate font-medium">{item.label}</span>
                <span className="ml-3 shrink-0 text-xs text-zinc-400">
                  {item.meta}
                </span>
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Right Actions */}
      <div className="flex items-center gap-2">
        {toast && (
          <span className="hidden items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-medium text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-400 lg:inline-flex">
            <Icon name="check" className="h-3.5 w-3.5" />
            {toast}
          </span>
        )}

        {/* Quick New Task */}
        <div className="relative">
          <button
            type="button"
            onClick={() => setOpenMenu((m) => (m === "task" ? null : "task"))}
            aria-expanded={openMenu === "task"}
            className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-indigo-600 px-3 text-xs font-semibold text-white shadow-sm shadow-indigo-600/20 transition-all hover:bg-indigo-500 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
          >
            <Icon name="plus" className="h-4 w-4" />
            <span className="hidden sm:inline">New Task</span>
          </button>

          {openMenu === "task" && (
            <form
              onSubmit={handleCreateTask}
              className="absolute right-0 top-full mt-2 w-72 rounded-2xl border border-zinc-200 bg-white p-3.5 shadow-xl shadow-zinc-950/10 dark:border-zinc-800 dark:bg-zinc-900"
            >
              <p className="mb-2 text-xs font-semibold text-zinc-900 dark:text-zinc-100">
                Quick Add Task
              </p>
              {taskError && (
                <p className="mb-2 rounded-lg bg-rose-50 px-2 py-1 text-[11px] font-medium text-rose-600 dark:bg-rose-500/10 dark:text-rose-300">
                  {taskError}
                </p>
              )}
              <input
                autoFocus
                type="text"
                value={taskTitle}
                onChange={(e) => {
                  setTaskTitle(e.target.value);
                  if (taskError) setTaskError(null);
                }}
                placeholder="Task title..."
                className="mb-2.5 h-9 w-full rounded-lg border border-zinc-200 bg-zinc-50 px-2.5 text-sm text-zinc-900 focus:border-indigo-500 focus:bg-white focus:outline-none dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-100"
              />
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] text-zinc-400">
                  {currentUser ? `Assigned to ${currentUser.name}` : "Sign in to save"}
                </span>
                <button
                  type="submit"
                  disabled={creatingTask}
                  className="rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-indigo-500 disabled:opacity-60"
                >
                  {creatingTask ? "Adding..." : "Add"}
                </button>
              </div>
            </form>
          )}
        </div>

        {/* Notifications */}
        <div className="relative">
          <button
            type="button"
            onClick={() => setOpenMenu((m) => (m === "notif" ? null : "notif"))}
            aria-label="Notifications"
            aria-expanded={openMenu === "notif"}
            className="relative inline-flex h-9 w-9 items-center justify-center rounded-xl border border-zinc-200/80 text-zinc-600 transition-colors hover:bg-zinc-100 hover:text-zinc-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 dark:border-zinc-800 dark:text-zinc-300 dark:hover:bg-zinc-900"
          >
            <Icon name="bell" className="h-[18px] w-[18px]" />
            {unreadCount > 0 && (
              <span className="absolute right-2 top-2 h-2 w-2 rounded-full bg-indigo-600 ring-2 ring-white dark:ring-zinc-950" />
            )}
          </button>

          {openMenu === "notif" && (
            <div className="absolute right-0 top-full mt-2 w-72 overflow-hidden rounded-2xl border border-zinc-200 bg-white shadow-xl shadow-zinc-950/10 dark:border-zinc-800 dark:bg-zinc-900">
              <div className="flex items-center justify-between border-b border-zinc-100 px-3.5 py-2.5 dark:border-zinc-800">
                <span className="text-xs font-semibold text-zinc-900 dark:text-zinc-100">
                  Notifications {unreadCount > 0 && `(${unreadCount})`}
                </span>
                {unreadCount > 0 && (
                  <button
                    type="button"
                    onClick={() =>
                      setNotifications((prev) =>
                        prev.map((n) => ({ ...n, unread: false })),
                      )
                    }
                    className="text-[11px] font-medium text-indigo-600 hover:underline dark:text-indigo-400"
                  >
                    Mark all read
                  </button>
                )}
              </div>
              <div className="divide-y divide-zinc-100 dark:divide-zinc-800/80">
                {notifications.map((n) => (
                  <button
                    key={n.id}
                    type="button"
                    onClick={() =>
                      setNotifications((prev) =>
                        prev.map((item) =>
                          item.id === n.id ? { ...item, unread: false } : item,
                        ),
                      )
                    }
                    className="flex w-full items-start gap-2.5 px-3.5 py-2.5 text-left transition-colors hover:bg-zinc-50 dark:hover:bg-zinc-800/50"
                  >
                    <span
                      className={`mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full ${
                        n.unread ? "bg-indigo-500" : "bg-transparent"
                      }`}
                    />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-xs font-medium text-zinc-800 dark:text-zinc-200">
                        {n.title}
                      </p>
                      <p className="text-[11px] text-zinc-400">{n.time}</p>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* User Menu */}
        <div className="relative">
          <button
            type="button"
            onClick={() => setOpenMenu((m) => (m === "user" ? null : "user"))}
            aria-label="User menu"
            aria-expanded={openMenu === "user"}
            className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-tr from-indigo-500 to-violet-500 text-xs font-semibold text-white shadow-sm transition-transform hover:scale-[1.03] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
          >
            {initials}
          </button>

          {openMenu === "user" && (
            <div
              role="menu"
              className="absolute right-0 top-full mt-2 w-48 rounded-2xl border border-zinc-200 bg-white p-1.5 shadow-xl shadow-zinc-950/10 dark:border-zinc-800 dark:bg-zinc-900"
            >
              <div className="border-b border-zinc-100 px-2.5 py-2 dark:border-zinc-800">
                <p className="truncate text-xs font-semibold text-zinc-900 dark:text-zinc-100">
                  {currentUser?.name ?? "Guest User"}
                </p>
                <p className="truncate text-[11px] text-zinc-500">
                  {currentUser?.email ?? "Not signed in"}
                </p>
              </div>
              <Link
                href="/dashboard/settings"
                role="menuitem"
                onClick={() => setOpenMenu(null)}
                className="mt-1 block rounded-lg px-2.5 py-2 text-xs text-zinc-700 hover:bg-zinc-100 dark:text-zinc-300 dark:hover:bg-zinc-800"
              >
                Account Settings
              </Link>
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  clearAuthSession();
                  setOpenMenu(null);
                  router.push("/auth/login");
                }}
                className="block w-full rounded-lg px-2.5 py-2 text-left text-xs text-rose-600 hover:bg-rose-50 dark:text-rose-400 dark:hover:bg-rose-500/10"
              >
                {currentUser ? "Sign out" : "Sign in"}
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}

export default Header;
