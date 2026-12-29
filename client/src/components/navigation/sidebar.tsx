"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { memo, useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { getStoredUser, subscribeAuth } from "@/src/lib/api";

export interface SidebarProps {
  mobileOpen?: boolean;
  onMobileClose?: () => void;
  collapsed?: boolean;
  onToggleCollapse?: () => void;
}

type NavIcon = "home" | "check" | "kanban" | "users" | "sparkles" | "calendar" | "chart" | "settings";

const ICON_PATHS: Record<NavIcon | "chevron" | "close" | "chevDown", string> = {
  home: "M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z",
  check: "M9 11l3 3L22 4M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11",
  kanban: "M4 4h4v16H4zM10 4h4v10h-4zM16 4h4v13h-4z",
  users: "M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2M9 7a4 4 0 1 0 0 8 4 4 0 0 0 0-8zM23 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75",
  sparkles: "M12 3l1.8 4.2L18 9l-4.2 1.8L12 15l-1.8-4.2L6 9l4.2-1.8L12 3zM5 16l.8 1.8L7.6 18.6l-1.8.8L5 21.2l-.8-1.8-1.8-.8 1.8-.8L5 16z",
  calendar: "M3 7a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2zm0 4h18M8 3v4M16 3v4",
  chart: "M4 20h16M7 16v-5M12 16V7M17 16v-8",
  settings: "M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6zm7.4-2.3a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V20a2 2 0 1 1-4 0v-.09a1.65 1.65 0 0 0-1-1.51 1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H4a2 2 0 1 1 0-4h.09a1.65 1.65 0 0 0 1.51-1 1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H10a1.65 1.65 0 0 0 1-1.51V4a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V10a1.65 1.65 0 0 0 1.51 1H20a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z",
  chevron: "M15 18l-6-6 6-6",
  close: "M18 6 6 18M6 6l12 12",
  chevDown: "M6 9l6 6 6-6",
};

const NAV_ITEMS: { label: string; href: string; icon: NavIcon; badge?: string }[] = [
  { label: "Overview", href: "/dashboard", icon: "home" },
  { label: "Team", href: "/dashboard/team", icon: "users" },
  { label: "AI Assistant", href: "/dashboard/ai", icon: "sparkles", badge: "AI" },
  { label: "My Tasks", href: "/dashboard/tasks", icon: "check" },
  { label: "Board", href: "/dashboard/board", icon: "kanban" },
  { label: "Calendar", href: "/dashboard/calendar", icon: "calendar" },
  { label: "Analytics", href: "/dashboard/analytics", icon: "chart" },
];

const MODULES = [
  { name: "Frontend", dot: "bg-sky-500" },
  { name: "Backend", dot: "bg-indigo-500" },
  { name: "Database", dot: "bg-emerald-500" },
  { name: "Security", dot: "bg-rose-500" },
];

const WORKSPACES = [
  { id: "product", name: "Product Team", plan: "Pro", initials: "PT" },
  { id: "eng", name: "Engineering", plan: "Team", initials: "EN" },
  { id: "personal", name: "Personal", plan: "Free", initials: "ME" },
];

const Icon = memo(function Icon({
  name,
  className = "h-[18px] w-[18px]",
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

export function Sidebar({
  mobileOpen,
  onMobileClose,
  collapsed,
  onToggleCollapse,
}: SidebarProps) {
  const pathname = usePathname();
  const [internalCollapsed, setInternalCollapsed] = useState(false);
  const [internalMobileOpen, setInternalMobileOpen] = useState(false);
  const [workspaceIdx, setWorkspaceIdx] = useState(0);
  const [wsOpen, setWsOpen] = useState(false);
  const wsRef = useRef<HTMLDivElement>(null);
  const currentUser = useSyncExternalStore(subscribeAuth, getStoredUser, () => null);
  const initials = currentUser?.name
    ? currentUser.name
        .split(" ")
        .map((p) => p[0])
        .join("")
        .slice(0, 2)
        .toUpperCase()
    : "GU";

  const isCollapsed = collapsed ?? internalCollapsed;
  const isMobileOpen = mobileOpen ?? internalMobileOpen;
  const workspace = WORKSPACES[workspaceIdx];

  const closeMobile = useCallback(() => {
    setWsOpen(false);
    if (onMobileClose) onMobileClose();
    else setInternalMobileOpen(false);
  }, [onMobileClose]);

  const toggleCollapse = useCallback(() => {
    if (onToggleCollapse) onToggleCollapse();
    else setInternalCollapsed((prev) => !prev);
  }, [onToggleCollapse]);

  // Listen for Header's mobile toggle event when rendered standalone in a server layout
  useEffect(() => {
    if (mobileOpen !== undefined) return;
    const onToggle = () => setInternalMobileOpen((prev) => !prev);
    window.addEventListener("tms:toggle-sidebar", onToggle);
    return () => window.removeEventListener("tms:toggle-sidebar", onToggle);
  }, [mobileOpen]);

  // Close popovers / drawer on Escape and outside click
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setWsOpen(false);
        closeMobile();
      }
    };
    const onClick = (e: MouseEvent) => {
      if (wsRef.current && !wsRef.current.contains(e.target as Node)) setWsOpen(false);
    };
    window.addEventListener("keydown", onKey);
    document.addEventListener("mousedown", onClick);
    return () => {
      window.removeEventListener("keydown", onKey);
      document.removeEventListener("mousedown", onClick);
    };
  }, [closeMobile]);

  const isActive = (href: string) =>
    href === "/dashboard" ? pathname === "/dashboard" : pathname.startsWith(href);

  return (
    <>
      {/* Mobile backdrop */}
      {isMobileOpen && (
        <div
          aria-hidden="true"
          onClick={closeMobile}
          className="fixed inset-0 z-40 bg-zinc-950/40 backdrop-blur-[2px] transition-opacity md:hidden"
        />
      )}

      <aside
        aria-label="Primary sidebar"
        className={`fixed inset-y-0 left-0 z-50 flex flex-col border-r border-zinc-200/80 bg-white/95 backdrop-blur-md transition-[width,transform] duration-200 ease-out dark:border-zinc-800/80 dark:bg-zinc-950/95 md:sticky md:top-0 md:z-30 md:h-screen md:translate-x-0 ${
          isMobileOpen ? "translate-x-0" : "-translate-x-full"
        } ${isCollapsed ? "w-[68px]" : "w-64"}`}
      >
        {/* Top brand & collapse */}
        <div className="flex h-16 items-center justify-between border-b border-zinc-200/70 px-3.5 dark:border-zinc-800/70">
          <Link
            href="/dashboard"
            onClick={closeMobile}
            className="flex items-center gap-2.5 overflow-hidden rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
          >
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 to-violet-600 text-xs font-bold text-white shadow-sm shadow-indigo-500/25">
              TF
            </span>
            {!isCollapsed && (
              <span className="truncate text-[15px] font-semibold tracking-tight text-zinc-900 dark:text-zinc-50">
                TaskFlow
              </span>
            )}
          </Link>

          <button
            type="button"
            onClick={toggleCollapse}
            aria-label={isCollapsed ? "Expand sidebar" : "Collapse sidebar"}
            className="hidden h-7 w-7 items-center justify-center rounded-lg text-zinc-500 transition-colors hover:bg-zinc-100 hover:text-zinc-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 dark:text-zinc-400 dark:hover:bg-zinc-800/70 dark:hover:text-zinc-100 md:inline-flex"
          >
            <Icon
              name="chevron"
              className={`h-4 w-4 transition-transform duration-200 ${isCollapsed ? "rotate-180" : ""}`}
            />
          </button>

          <button
            type="button"
            onClick={closeMobile}
            aria-label="Close sidebar"
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-zinc-500 hover:bg-zinc-100 hover:text-zinc-900 dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-zinc-100 md:hidden"
          >
            <Icon name="close" className="h-4 w-4" />
          </button>
        </div>

        {/* Workspace Switcher */}
        <div ref={wsRef} className="relative px-3 pt-3">
          <button
            type="button"
            onClick={() => setWsOpen((o) => !o)}
            aria-expanded={wsOpen}
            title={isCollapsed ? workspace.name : undefined}
            className={`flex w-full items-center gap-2.5 rounded-xl border border-zinc-200/80 bg-zinc-50/70 p-2 text-left transition-colors hover:bg-zinc-100/80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 dark:border-zinc-800/80 dark:bg-zinc-900/60 dark:hover:bg-zinc-900 ${
              isCollapsed ? "justify-center" : "justify-between"
            }`}
          >
            <div className="flex min-w-0 items-center gap-2.5">
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-zinc-900 text-[10px] font-semibold text-white dark:bg-zinc-100 dark:text-zinc-900">
                {workspace.initials}
              </span>
              {!isCollapsed && (
                <div className="min-w-0">
                  <p className="truncate text-xs font-semibold text-zinc-900 dark:text-zinc-100">
                    {workspace.name}
                  </p>
                  <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
                    {workspace.plan} Workspace
                  </p>
                </div>
              )}
            </div>
            {!isCollapsed && <Icon name="chevDown" className="h-3.5 w-3.5 text-zinc-400" />}
          </button>

          {wsOpen && (
            <div
              role="menu"
              className="absolute left-3 right-3 top-full z-20 mt-1.5 min-w-[190px] rounded-xl border border-zinc-200 bg-white p-1.5 shadow-lg shadow-zinc-950/5 dark:border-zinc-800 dark:bg-zinc-900"
            >
              {WORKSPACES.map((ws, i) => (
                <button
                  key={ws.id}
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setWorkspaceIdx(i);
                    setWsOpen(false);
                  }}
                  className={`flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-left text-xs transition-colors ${
                    i === workspaceIdx
                      ? "bg-indigo-50 font-medium text-indigo-600 dark:bg-indigo-500/15 dark:text-indigo-400"
                      : "text-zinc-700 hover:bg-zinc-100 dark:text-zinc-300 dark:hover:bg-zinc-800"
                  }`}
                >
                  <span className="truncate">{ws.name}</span>
                  <span className="text-[10px] text-zinc-400">{ws.plan}</span>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Navigation Links */}
        <nav className="flex-1 space-y-6 overflow-y-auto px-3 py-4">
          <div className="space-y-1">
            {!isCollapsed && (
              <p className="px-2.5 pb-1 text-[11px] font-medium uppercase tracking-wider text-zinc-400 dark:text-zinc-500">
                Workspace
              </p>
            )}
            {NAV_ITEMS.map((item) => {
              const active = isActive(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={closeMobile}
                  title={isCollapsed ? item.label : undefined}
                  aria-current={active ? "page" : undefined}
                  className={`group flex items-center gap-3 rounded-xl px-2.5 py-2 text-sm font-medium transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 ${
                    isCollapsed ? "justify-center" : "justify-between"
                  } ${
                    active
                      ? "bg-indigo-50 text-indigo-600 shadow-xs dark:bg-indigo-500/15 dark:text-indigo-400"
                      : "text-zinc-600 hover:bg-zinc-100/80 hover:text-zinc-900 dark:text-zinc-400 dark:hover:bg-zinc-900 dark:hover:text-zinc-100"
                  }`}
                >
                  <span className="flex items-center gap-3 truncate">
                    <Icon name={item.icon} />
                    {!isCollapsed && <span className="truncate">{item.label}</span>}
                  </span>
                  {!isCollapsed && item.badge && (
                    <span
                      className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                        active
                          ? "bg-indigo-600 text-white dark:bg-indigo-500"
                          : "bg-zinc-100 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300"
                      }`}
                    >
                      {item.badge}
                    </span>
                  )}
                </Link>
              );
            })}
          </div>

          {/* Modules */}
          <div className="space-y-1">
            {!isCollapsed && (
              <p className="px-2.5 pb-1 text-[11px] font-medium uppercase tracking-wider text-zinc-400 dark:text-zinc-500">
                Modules
              </p>
            )}
            {MODULES.map((mod) => (
              <Link
                key={mod.name}
                href={`/dashboard/tasks?category=${encodeURIComponent(mod.name)}`}
                onClick={closeMobile}
                title={isCollapsed ? mod.name : undefined}
                className={`flex items-center rounded-xl px-2.5 py-2 text-sm text-zinc-600 transition-colors hover:bg-zinc-100/80 hover:text-zinc-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 dark:text-zinc-400 dark:hover:bg-zinc-900 dark:hover:text-zinc-100 ${
                  isCollapsed ? "justify-center" : "justify-between"
                }`}
              >
                <span className="flex min-w-0 items-center gap-3">
                  <span className={`h-2 w-2 shrink-0 rounded-full ${mod.dot}`} />
                  {!isCollapsed && <span className="truncate">{mod.name}</span>}
                </span>
              </Link>
            ))}
          </div>
        </nav>

        {/* Footer Settings & Profile */}
        <div className="space-y-1 border-t border-zinc-200/70 p-3 dark:border-zinc-800/70">
          <Link
            href="/dashboard/settings"
            onClick={closeMobile}
            title={isCollapsed ? "Settings" : undefined}
            aria-current={isActive("/dashboard/settings") ? "page" : undefined}
            className={`flex items-center gap-3 rounded-xl px-2.5 py-2 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 ${
              isCollapsed ? "justify-center" : ""
            } ${
              isActive("/dashboard/settings")
                ? "bg-indigo-50 text-indigo-600 dark:bg-indigo-500/15 dark:text-indigo-400"
                : "text-zinc-600 hover:bg-zinc-100/80 hover:text-zinc-900 dark:text-zinc-400 dark:hover:bg-zinc-900 dark:hover:text-zinc-100"
            }`}
          >
            <Icon name="settings" />
            {!isCollapsed && <span>Settings</span>}
          </Link>

          <div
            className={`flex items-center gap-2.5 rounded-xl p-2 ${
              isCollapsed ? "justify-center" : ""
            }`}
          >
            <div className="relative flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-gradient-to-tr from-indigo-500 to-violet-500 text-xs font-semibold text-white">
              {initials}
              <span className="absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-full border-2 border-white bg-emerald-500 dark:border-zinc-950" />
            </div>
            {!isCollapsed && (
              <div className="min-w-0 flex-1">
                <p className="truncate text-xs font-semibold text-zinc-900 dark:text-zinc-100">
                  {currentUser?.name ?? "Guest User"}
                </p>
                <p className="truncate text-[11px] capitalize text-zinc-500 dark:text-zinc-400">
                  {currentUser?.role ?? "Not signed in"}
                </p>
              </div>
            )}
          </div>
        </div>
      </aside>
    </>
  );
}

export default Sidebar;
