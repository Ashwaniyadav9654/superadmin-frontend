"use client";

/**
 * SuperAdminSidebar.tsx
 * Matches TeacherSidebar aesthetic: white/slate-900, indigo accent
 * 7 tabs: Dashboard, Organizations, Subscriptions & Billing, Users,
 *         Analytics & Reports, Audit & Logs, Settings
 */

import {
  Home, Building2, CreditCard, Users, BarChart3, Shield, Settings,
} from "lucide-react";
import React, { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname, useRouter } from "next/navigation";

// ── Types ─────────────────────────────────────────────────────────────────────

type NavItem = {
  name: string;
  icon: React.ReactNode;
  path: string;
  dividerAfter?: boolean;
};

interface SuperAdminUser {
  id: string;
  name: string;
  email: string;
  role: string;
}

// ── Navigation ────────────────────────────────────────────────────────────────

const NAV_ITEMS: NavItem[] = [
  { icon: <Home        size={18} strokeWidth={1.7} />, name: "Dashboard",              path: "/dashboard" },
  { icon: <Building2   size={18} strokeWidth={1.6} />, name: "Organizations",           path: "/organizations", dividerAfter: true },
  { icon: <CreditCard  size={18} strokeWidth={1.6} />, name: "Subscriptions & Billing", path: "/subscriptions" },
  { icon: <Users       size={18} strokeWidth={1.6} />, name: "Users",                   path: "/users" },
  { icon: <BarChart3   size={18} strokeWidth={1.6} />, name: "Analytics & Reports",     path: "/analytics", dividerAfter: true },
  { icon: <Shield      size={18} strokeWidth={1.6} />, name: "Audit & Logs",            path: "/audit" },
  { icon: <Settings    size={18} strokeWidth={1.6} />, name: "Settings",                path: "/settings" },
];

// ── Helpers ───────────────────────────────────────────────────────────────────

const MenuDivider = () => (
  <li aria-hidden>
    <div className="mx-3 my-2 h-px bg-slate-100 dark:bg-slate-800" />
  </li>
);

const LogoutIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden>
    <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"
      stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    <polyline points="16 17 21 12 16 7"
      stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    <line x1="21" y1="12" x2="9" y2="12"
      stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

// ── Token helpers (same pattern as SuperAdminDashboard) ──────────────────────

const getToken = () => (typeof window !== "undefined" ? localStorage.getItem("sa_token") : null);
const clearToken = () => localStorage.removeItem("sa_token");
const getSAUser = (): SuperAdminUser | null => {
  if (typeof window === "undefined") return null;
  const raw = localStorage.getItem("sa_user");
  try { return raw ? JSON.parse(raw) : null; } catch { return null; }
};

// ── Main Component ────────────────────────────────────────────────────────────

interface SuperAdminSidebarProps {
  isExpanded?: boolean;
  isHovered?: boolean;
  setIsHovered?: (v: boolean) => void;
  isMobileOpen?: boolean;
}

const SuperAdminSidebar: React.FC<SuperAdminSidebarProps> = ({
  isExpanded = true,
  isHovered = false,
  setIsHovered = () => {},
  isMobileOpen = false,
}) => {
  const pathname = usePathname();
  const router   = useRouter();
  const [user, setUser] = useState<SuperAdminUser | null>(null);

  useEffect(() => { setUser(getSAUser()); }, []);

  const show    = isExpanded || isHovered || isMobileOpen;
  const isActive = useCallback((path: string) => pathname === path, [pathname]);

  const handleLogout = () => {
    clearToken();
    localStorage.removeItem("sa_user");
    router.push("/sign-in");
  };

  const displayName = user?.name ?? "SuperAdmin";
  const email       = user?.email ?? "";
  const initial     = displayName.charAt(0).toUpperCase();

  return (
    <aside
      className={[
        "fixed top-0 left-0 flex flex-col",
        "bg-white dark:bg-slate-900",
        "border-r border-slate-200 dark:border-slate-800",
        "h-screen z-50 transition-all duration-300 ease-in-out overflow-hidden",
        isExpanded || isMobileOpen ? "w-[272px]" : isHovered ? "w-[272px]" : "w-[72px]",
        isMobileOpen ? "translate-x-0" : "-translate-x-full",
        "lg:translate-x-0",
      ].join(" ")}
      onMouseEnter={() => !isExpanded && setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
    >
      {/* ── Logo ── */}
      <div className={`flex items-center h-16 border-b border-slate-200 dark:border-slate-800 flex-shrink-0 ${!show ? "lg:justify-center" : "justify-start px-4"}`}>
        <Link href="/dashboard" className="flex items-center gap-3">
          <Image
            src="/images/logo/svg-logo.svg"
            alt="AlignAI"
            width={32}
            height={32}
            priority
          />
          {show && (
            <div className="flex flex-col leading-tight">
              <span className="text-[1.1rem] font-semibold tracking-tight text-gray-900 dark:text-white">
                AlignAI
              </span>
              <span className="text-[9px] font-bold uppercase tracking-widest text-indigo-500">
                Control Panel
              </span>
            </div>
          )}
        </Link>
      </div>

      {/* ── Scrollable nav ── */}
      <div className="flex flex-col overflow-y-auto overflow-x-hidden no-scrollbar flex-1 px-3 py-4">
        <nav aria-label="SuperAdmin navigation">
          <ul className="flex flex-col gap-0.5" role="list">
            {NAV_ITEMS.map((nav) => (
              <React.Fragment key={nav.path}>
                <li>
                  <Link
                    href={nav.path}
                    aria-current={isActive(nav.path) ? "page" : undefined}
                    className={[
                      "flex items-center gap-3 px-3 py-2.5 rounded-md transition-all duration-150 group",
                      !show ? "lg:justify-center" : "justify-start",
                      isActive(nav.path)
                        ? "bg-indigo-50 dark:bg-indigo-950/40 text-indigo-700 dark:text-indigo-300"
                        : "text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white",
                    ].join(" ")}
                  >
                    <span className={`flex-shrink-0 ${
                      isActive(nav.path)
                        ? "text-indigo-600 dark:text-indigo-400"
                        : "text-slate-400 dark:text-slate-500 group-hover:text-slate-600 dark:group-hover:text-slate-300"
                    }`}>
                      {nav.icon}
                    </span>

                    {show && (
                      <span className="text-[13px] font-medium flex-1 truncate">{nav.name}</span>
                    )}

                    {isActive(nav.path) && show && (
                      <span className="w-1 h-4 rounded-full bg-indigo-500 flex-shrink-0" />
                    )}
                  </Link>
                </li>
                {nav.dividerAfter && <MenuDivider />}
              </React.Fragment>
            ))}
          </ul>
        </nav>
      </div>

      {/* ── User area ── */}
      <div className={`px-3 pb-4 pt-3 border-t border-slate-200 dark:border-slate-800 flex-shrink-0 space-y-2 ${!show ? "items-center flex flex-col" : ""}`}>
        {show ? (
          <div className="flex items-center gap-2.5 px-3 py-2.5 rounded-md bg-slate-50 dark:bg-slate-800/60">
            <div className="w-7 h-7 rounded-full bg-indigo-600 flex items-center justify-center text-white text-xs font-bold flex-shrink-0">
              {initial}
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-[12px] font-semibold text-slate-900 dark:text-white truncate leading-tight">{displayName}</p>
              <p className="text-[10px] text-slate-400 truncate leading-tight">{email}</p>
            </div>
            <span className="text-[9px] px-1.5 py-0.5 rounded-sm font-bold uppercase tracking-wide bg-indigo-100 text-indigo-600 dark:bg-indigo-900/40 dark:text-indigo-400 flex-shrink-0">
              Super
            </span>
          </div>
        ) : (
          <div className="w-8 h-8 rounded-full bg-indigo-600 flex items-center justify-center text-white text-xs font-bold mx-auto">
            {initial}
          </div>
        )}

        <button
          onClick={handleLogout}
          className={[
            "flex items-center gap-2.5 px-3 py-2 rounded-md w-full",
            "text-slate-500 dark:text-slate-500 hover:text-rose-600 dark:hover:text-rose-400",
            "hover:bg-rose-50 dark:hover:bg-rose-900/20",
            "border border-slate-200 dark:border-slate-700",
            "hover:border-rose-200 dark:hover:border-rose-800",
            "transition-all duration-150 text-[12px] font-medium",
            !show ? "justify-center" : "justify-start",
          ].join(" ")}
        >
          <LogoutIcon />
          {show && <span>Sign Out</span>}
        </button>
      </div>
    </aside>
  );
};

export default SuperAdminSidebar;