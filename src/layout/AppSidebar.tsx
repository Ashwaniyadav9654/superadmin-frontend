"use client";
import {
  LayoutDashboard,
  BookOpen,
  Video,
  Bot,
  BookMarked,
  BarChart3,
  Award,
  NotebookPen,
} from "lucide-react";
import React, { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { useUser, useClerk } from "@clerk/nextjs";
import { useSidebar } from "@/context/SidebarContext";
import LogoutConfirmationModal from "@/components/modals/LogoutConfirmationModal";
import { HorizontaLDots } from "@/icons/index";

// ── Types ─────────────────────────────────────────────────────────────────────

type NavItem = {
  name: string;
  icon: React.ReactNode;
  path: string;
  dividerAfter?: boolean;
};

// ── Navigation Definition (Student) ──────────────────────────────────────────

const NAV_ITEMS: NavItem[] = [
  {
    icon: <LayoutDashboard strokeWidth={1.7} />,
    name: "Dashboard",
    path: "/dashboard",
  },
  {
    icon: <BookOpen strokeWidth={1.6} />,
    name: "My Batches",
    path: "/my-batches",
  },
  {
    icon: <Video strokeWidth={1.6} />,
    name: "Lecture Hub",
    path: "/lecture-hub",
  },
  {
    icon: <Bot strokeWidth={1.6} />,
    name: "Align Assistant",
    path: "/align-assistant",
  },
  {
    icon: <BookMarked strokeWidth={1.6} />,
    name: "My Tests",
    path: "/my-tests",
  },
  {
    icon: <NotebookPen strokeWidth={1.6} />,
    name: "Assignments",
    path: "/assignments",
  },
  {
    icon: <BarChart3 strokeWidth={1.6} />,
    name: "Performance Analytics",
    path: "/performance",
  },
  {
    icon: <Award strokeWidth={1.6} />,
    name: "Record Access",
    path: "/my-records",
  },
];

// ── Small Helpers ─────────────────────────────────────────────────────────────

const MenuDivider: React.FC = () => (
  <li aria-hidden>
    <hr className="my-2 border-gray-200 dark:border-gray-700" />
  </li>
);

const LogoutIcon: React.FC = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden>
    <path
      d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <polyline
      points="16 17 21 12 16 7"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <line
      x1="21"
      y1="12"
      x2="9"
      y2="12"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

const RoleBadge: React.FC = () => (
  <span className="text-[10px] px-2 py-0.5 rounded-full font-semibold uppercase tracking-wide bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-300">
    student
  </span>
);

const SidebarLogo: React.FC<{ show: boolean }> = ({ show }) => (
  <Link href="/dashboard" className="flex items-center">
    {show ? (
      <>
        <Image
          className="block dark:hidden"
          src="/images/logo/svg-full-logo-dark.svg"
          alt="Align AI"
          width={120}
          height={36}
          priority
        />
        <Image
          className="hidden dark:block"
          src="/images/logo/svg-full-logo.svg"
          alt="Align AI"
          width={120}
          height={36}
          priority
        />
      </>
    ) : (
      <Image
        src="/images/logo/svg-logo.svg"
        alt="Align AI"
        width={32}
        height={32}
        priority
      />
    )}
  </Link>
);

// ── Main Component ────────────────────────────────────────────────────────────

const StudentSidebar: React.FC = () => {
  const { isExpanded, isMobileOpen, isHovered, setIsHovered } = useSidebar();
  const { isSignedIn, user } = useUser();
  const { signOut } = useClerk();
  const pathname = usePathname();

  const show = isExpanded || isHovered || isMobileOpen;

  const isActive = useCallback(
    (path: string) => path === pathname,
    [pathname]
  );

  const [isLogoutModalOpen, setLogoutModalOpen] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  const handleConfirmLogout = async () => {
    setIsLoggingOut(true);
    try {
      await signOut();
    } finally {
      setIsLoggingOut(false);
      setLogoutModalOpen(false);
    }
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && isLogoutModalOpen && !isLoggingOut)
        setLogoutModalOpen(false);
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [isLogoutModalOpen, isLoggingOut]);

  const email = user?.emailAddresses[0]?.emailAddress ?? "";
  const displayName = user?.firstName ?? email.split("@")[0] ?? "User";
  const initial = (user?.firstName?.charAt(0) ?? email.charAt(0) ?? "U").toUpperCase();

  return (
    <>
      <aside
        className={[
          "fixed top-0 left-0 mt-16 lg:mt-0 px-5 flex flex-col",
          "bg-white dark:bg-gray-900",
          "border-r border-gray-200 dark:border-gray-800",
          "h-screen z-50 transition-all duration-300 ease-in-out",
          isExpanded || isMobileOpen
            ? "w-[290px]"
            : isHovered
            ? "w-[290px]"
            : "w-[90px]",
          isMobileOpen ? "translate-x-0" : "-translate-x-full",
          "lg:translate-x-0",
        ].join(" ")}
        onMouseEnter={() => !isExpanded && setIsHovered(true)}
        onMouseLeave={() => setIsHovered(false)}
      >
        {/* ── Logo ── */}
        <div
          className={`py-8 flex ${
            !show ? "lg:justify-center" : "justify-start"
          }`}
        >
          <SidebarLogo show={show} />
        </div>

        {/* ── Scrollable body ── */}
        <div className="flex flex-col overflow-y-auto no-scrollbar flex-1">
          <nav aria-label="Main navigation" className="mb-6">
            <h2
              className={`mb-4 text-xs uppercase leading-5 text-gray-400 flex ${
                !show ? "lg:justify-center" : "justify-start"
              }`}
            >
              {show ? "Menu" : <HorizontaLDots />}
            </h2>

            <ul className="flex flex-col gap-1" role="list">
              {NAV_ITEMS.map((nav) => (
                <React.Fragment key={nav.path}>
                  <li>
                    <Link
                      href={nav.path}
                      aria-current={isActive(nav.path) ? "page" : undefined}
                      className={[
                        "flex items-center gap-3 px-3 py-2.5 rounded-lg",
                        "transition-all duration-150 group",
                        !show ? "lg:justify-center" : "justify-start",
                        isActive(nav.path)
                          ? "bg-purple-50 dark:bg-purple-900/20 text-purple-700 dark:text-purple-300"
                          : "text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800 hover:text-gray-900 dark:hover:text-white",
                      ].join(" ")}
                    >
                      <span
                        className={`flex-shrink-0 ${
                          isActive(nav.path)
                            ? "text-purple-600 dark:text-purple-400"
                            : "text-gray-500 dark:text-gray-400 group-hover:text-gray-700 dark:group-hover:text-gray-300"
                        }`}
                      >
                        {nav.icon}
                      </span>
                      {show && (
                        <span className="text-sm font-medium flex-1 truncate">
                          {nav.name}
                        </span>
                      )}
                    </Link>
                  </li>
                  {nav.dividerAfter && <MenuDivider />}
                </React.Fragment>
              ))}
            </ul>
          </nav>

          {/* ── User card + logout ── */}
          {isSignedIn && (
            <div className="mt-auto pb-6 space-y-3">
              {show && (
                <div className="p-3 rounded-lg bg-gray-50 dark:bg-gray-800">
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-full bg-gradient-to-br from-blue-500 to-blue-700 flex items-center justify-center text-white text-sm font-semibold flex-shrink-0">
                      {initial}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <p className="text-sm font-medium text-gray-900 dark:text-white truncate">
                          {displayName}
                        </p>
                        <RoleBadge />
                      </div>
                      <p className="text-xs text-gray-500 dark:text-gray-400 truncate">
                        {email}
                      </p>
                    </div>
                  </div>
                </div>
              )}

              <button
                onClick={() => setLogoutModalOpen(true)}
                className={[
                  "w-full flex items-center gap-3 px-3 py-2.5 rounded-lg",
                  "text-red-600 hover:text-red-700 hover:bg-red-50",
                  "dark:text-red-400 dark:hover:text-red-300 dark:hover:bg-red-900/20",
                  "border border-red-200 dark:border-red-800",
                  "transition-all duration-200",
                  !show ? "justify-center" : "justify-start",
                ].join(" ")}
              >
                <LogoutIcon />
                {show && <span className="text-sm font-medium">Sign Out</span>}
              </button>
            </div>
          )}
        </div>
      </aside>

      <LogoutConfirmationModal
        isOpen={isLogoutModalOpen}
        onClose={() => !isLoggingOut && setLogoutModalOpen(false)}
        onConfirm={handleConfirmLogout}
        userName={user?.firstName ?? undefined}
        userEmail={email || undefined}
        isLoading={isLoggingOut}
      />
    </>
  );
};

export default StudentSidebar;