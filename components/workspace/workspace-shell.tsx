"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  FileCode2,
  Fingerprint,
  BadgeDollarSign,
  Database,
  Terminal,
  PlayCircle,
  PanelLeft,
  ChevronRight,
  ChevronDown,
  Sun,
  Moon,
  LogOut,
  ShieldCheck,
  X,
} from "lucide-react";
import { useTheme } from "@/components/providers/theme-provider";
import { SpecterLogo } from "@/components/brand/specter-logo";
import type { SessionUser } from "@/lib/auth/session";
import { cn } from "@/lib/utils";

interface WorkspaceShellProps {
  user: SessionUser;
  dsaSheetsNav?: { slug: string; title: string }[];
  youtubeSeriesNav?: { slug: string; title: string }[];
  children: React.ReactNode;
}

interface NavLeaf {
  label: string;
  href: string;
  icon: React.ComponentType<{ className?: string }>;
  section?: string;
  subItems?: { label: string; href: string }[];
}

export function WorkspaceShell({
  user,
  dsaSheetsNav = [],
  youtubeSeriesNav = [],
  children,
}: WorkspaceShellProps) {
  const pathname = usePathname();
  const { theme, toggleTheme } = useTheme();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [expandedGroups, setExpandedGroups] = useState<Record<string, boolean>>({
    "YouTube Series": true,
    "DSA Sheets": true,
  });

  const navItems: NavLeaf[] = useMemo(
    () => [
      { label: "Online Compiler", href: "/preparation/compiler", icon: Terminal },
      {
        label: "YouTube Series",
        href: "/preparation/youtube-series",
        icon: PlayCircle,
        subItems: youtubeSeriesNav.map((s) => ({
          label: s.title,
          href: `/preparation/youtube-series/${s.slug}`,
        })),
      },
      {
        label: "DSA Sheets",
        href: "/preparation/dsa-sheets",
        icon: FileCode2,
        section: "SHEETS",
        subItems: dsaSheetsNav.map((s) => ({
          label: s.title,
          href: `/preparation/dsa-sheets/${s.slug}`,
        })),
      },
      {
        label: "20 DSA Patterns",
        href: "/preparation/20-essential-dsa-patterns",
        icon: Fingerprint,
      },
      {
        label: "Package Wise DSA",
        href: "/preparation/package-wise-dsa-sheet",
        icon: BadgeDollarSign,
      },
      { label: "SQL Sheet", href: "/preparation/sql-sheet", icon: Database },
    ],
    [dsaSheetsNav, youtubeSeriesNav]
  );

  const breadcrumbs = useMemo(() => {
    const parts = pathname.split("/").filter(Boolean);
    const pretty = (seg: string) =>
      seg === "compiler"
        ? "Online Compiler"
        : seg === "youtube-series"
          ? "YouTube Series"
          : seg
              .replace(/-/g, " ")
              .replace(/\b\w/g, (c) => c.toUpperCase())
              .replace(/\bDsa\b/g, "DSA")
              .replace(/\bSql\b/g, "SQL");

    return parts.map((p, idx) => ({
      label: pretty(p),
      href: "/" + parts.slice(0, idx + 1).join("/"),
    }));
  }, [pathname]);

  const initials = (user.fullName || "S")
    .split(" ")
    .map((s) => s[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  const toggleGroup = (label: string) => {
    setExpandedGroups((prev) => ({ ...prev, [label]: !prev[label] }));
  };

  const renderNavContent = (isMobile = false) => (
    <div className="flex flex-col h-full bg-sidebar text-sidebar-foreground border-r border-sidebar-border">
      <div
        className={cn(
          "h-16 px-4 flex items-center shrink-0",
          isMobile ? "justify-between" : "justify-center"
        )}
      >
        <Link href="/" onClick={() => setMobileOpen(false)}>
          <SpecterLogo
            showText={isMobile || !collapsed}
            textClassName="text-lg md:text-xl"
          />
        </Link>
        {isMobile && (
          <button
            type="button"
            onClick={() => setMobileOpen(false)}
            aria-label="Close sidebar"
            className="p-1.5 rounded-lg hover:bg-zinc-200 dark:hover:bg-zinc-800"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      <div className="flex-1 overflow-y-auto px-3 py-4 space-y-1.5">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive =
            pathname === item.href || pathname.startsWith(`${item.href}/`);
          const hasSubs = Boolean(item.subItems && item.subItems.length > 0);
          const isExpanded = Boolean(expandedGroups[item.label]);

          return (
            <div key={item.label}>
              {item.section && (isMobile || !collapsed) && (
                <div className="px-2.5 pt-4 pb-1.5 text-[11px] font-semibold uppercase tracking-wider text-zinc-400 dark:text-zinc-500">
                  {item.section}
                </div>
              )}
              <div
                className={cn(
                  "flex items-center justify-between rounded-lg transition-colors",
                  isActive
                    ? "bg-zinc-200/80 dark:bg-zinc-800/80 text-black dark:text-white font-medium"
                    : "text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-900 hover:text-black dark:hover:text-white"
                )}
              >
                <Link
                  href={item.href}
                  onClick={() => setMobileOpen(false)}
                  title={item.label}
                  className={cn(
                    "flex-1 flex items-center gap-3 px-2.5 py-2.5 text-[13px] min-w-0",
                    !isMobile && collapsed && "justify-center px-0"
                  )}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  {(isMobile || !collapsed) && (
                    <span className="truncate">{item.label}</span>
                  )}
                </Link>

                {hasSubs && (isMobile || !collapsed) && (
                  <button
                    type="button"
                    onClick={() => toggleGroup(item.label)}
                    aria-label={`Toggle ${item.label}`}
                    className="p-2 text-zinc-400 hover:text-black dark:hover:text-white cursor-pointer"
                  >
                    {isExpanded ? (
                      <ChevronDown className="w-3.5 h-3.5" />
                    ) : (
                      <ChevronRight className="w-3.5 h-3.5" />
                    )}
                  </button>
                )}
              </div>

              {hasSubs && isExpanded && (isMobile || !collapsed) && (
                <div className="mt-1 ml-4 pl-3 border-l border-zinc-200 dark:border-zinc-800 space-y-0.5">
                  {item.subItems!.map((sub) => {
                    const subActive = pathname === sub.href;
                    return (
                      <Link
                        key={sub.href}
                        href={sub.href}
                        onClick={() => setMobileOpen(false)}
                        className={cn(
                          "block px-2.5 py-1.5 rounded-md text-xs transition-colors truncate",
                          subActive
                            ? "bg-zinc-200/80 dark:bg-zinc-800/85 text-black dark:text-white font-medium"
                            : "text-zinc-500 dark:text-zinc-400 hover:text-black dark:hover:text-white"
                        )}
                      >
                        {sub.label}
                      </Link>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {user.isAdmin && (
        <div className="p-3 border-t border-sidebar-border shrink-0">
          <Link
            href="/admin"
            onClick={() => setMobileOpen(false)}
            className={cn(
              "flex items-center gap-3 px-3 py-2.5 rounded-xl bg-[#FF6000]/10 border border-[#FF6000]/30 text-[#FF6000] text-xs font-semibold hover:bg-[#FF6000]/20 transition-colors",
              !isMobile && collapsed && "justify-center px-0"
            )}
          >
            <ShieldCheck className="w-4 h-4 shrink-0" />
            {(isMobile || !collapsed) && <span>Admin CMS</span>}
          </Link>
        </div>
      )}
    </div>
  );

  return (
    <div className="min-h-screen flex bg-zinc-50 dark:bg-[#09090B] text-black dark:text-white">
      <aside
        data-sidebar="sidebar"
        className={cn(
          "hidden md:block shrink-0 sticky top-0 h-screen transition-all duration-200",
          collapsed ? "w-[64px]" : "w-60"
        )}
      >
        {renderNavContent(false)}
      </aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 md:hidden flex">
          <div
            onClick={() => setMobileOpen(false)}
            className="fixed inset-0 bg-black/60 backdrop-blur-xs"
          />
          <aside className="relative z-10 w-72 max-w-[85vw] h-full">
            {renderNavContent(true)}
          </aside>
        </div>
      )}

      <div className="flex-1 flex flex-col min-w-0">
        <header className="sticky top-0 z-30 h-16 shrink-0 flex items-center justify-between border-b border-zinc-200 dark:border-zinc-900 bg-white/90 dark:bg-[#09090B]/90 backdrop-blur-md px-4 sm:px-6 lg:px-10">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => {
                if (window.innerWidth < 768) {
                  setMobileOpen((p) => !p);
                } else {
                  setCollapsed((p) => !p);
                }
              }}
              aria-label="Toggle sidebar"
              className="p-2 rounded-lg text-zinc-500 hover:text-black dark:hover:text-white hover:bg-zinc-100 dark:hover:bg-zinc-900 transition-colors cursor-pointer"
            >
              <PanelLeft className="w-4 h-4" />
            </button>

            <span className="h-4 w-px bg-zinc-200 dark:bg-zinc-800 hidden sm:inline-block" />

            <nav
              aria-label="Breadcrumb"
              className="hidden sm:flex items-center gap-1.5 text-xs md:text-sm truncate"
            >
              {breadcrumbs.map((bc, idx) => {
                const isLast = idx === breadcrumbs.length - 1;
                return (
                  <React.Fragment key={bc.href}>
                    {idx > 0 && (
                      <ChevronRight className="w-3.5 h-3.5 text-zinc-400 shrink-0" />
                    )}
                    <Link
                      href={bc.href}
                      className={cn(
                        "truncate transition-colors",
                        isLast
                          ? "font-medium text-black dark:text-white"
                          : "text-zinc-500 hover:text-black dark:hover:text-white"
                      )}
                    >
                      {bc.label}
                    </Link>
                  </React.Fragment>
                );
              })}
            </nav>
          </div>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={toggleTheme}
              aria-label="Toggle theme"
              className="relative w-14 h-7 rounded-full border border-zinc-300 dark:border-zinc-700 bg-zinc-200 dark:bg-zinc-900 flex items-center px-1 transition-colors cursor-pointer"
            >
              <span
                className={cn(
                  "w-5 h-5 rounded-full bg-white text-zinc-900 border border-zinc-300 dark:border-zinc-600 flex items-center justify-center shadow transition-transform duration-200",
                  theme === "dark" ? "translate-x-7" : "translate-x-0"
                )}
              >
                {theme === "dark" ? (
                  <Moon className="w-3 h-3 text-zinc-900" />
                ) : (
                  <Sun className="w-3 h-3 text-zinc-700" />
                )}
              </span>
            </button>

            <div className="relative">
              <button
                type="button"
                onClick={() => setUserMenuOpen((prev) => !prev)}
                className="inline-flex items-center gap-2 rounded-full pl-1.5 pr-3 py-1 border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 hover:border-zinc-400 dark:hover:border-zinc-600 transition-colors cursor-pointer"
              >
                {user.avatarUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={user.avatarUrl}
                    alt={user.fullName}
                    className="w-6 h-6 rounded-full object-cover"
                  />
                ) : (
                  <span className="w-6 h-6 rounded-full bg-gradient-to-br from-[#6C47FF] to-fuchsia-500 text-white text-[11px] font-bold flex items-center justify-center">
                    {initials}
                  </span>
                )}
                <span className="text-xs font-medium max-w-[100px] truncate hidden sm:inline">
                  {user.fullName}
                </span>
                <ChevronDown className="w-3.5 h-3.5 text-zinc-400" />
              </button>

              {userMenuOpen && (
                <div
                  onMouseLeave={() => setUserMenuOpen(false)}
                  className="absolute right-0 mt-2 w-56 rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 shadow-2xl p-2 z-50"
                >
                  <div className="px-3 py-2 border-b border-zinc-200 dark:border-zinc-800/80 mb-1">
                    <p className="text-xs font-semibold truncate">{user.fullName}</p>
                    <p className="text-[11px] text-zinc-500 truncate">{user.email}</p>
                  </div>
                  <Link
                    href="/"
                    onClick={() => setUserMenuOpen(false)}
                    className="block px-3 py-2 rounded-xl text-xs hover:bg-zinc-100 dark:hover:bg-zinc-900 transition-colors"
                  >
                    Home Page
                  </Link>
                  {user.isAdmin && (
                    <Link
                      href="/admin"
                      onClick={() => setUserMenuOpen(false)}
                      className="block px-3 py-2 rounded-xl text-xs font-semibold text-[#FF6000] hover:bg-zinc-100 dark:hover:bg-zinc-900 transition-colors"
                    >
                      Admin CMS
                    </Link>
                  )}
                  <form action="/auth/signout" method="post">
                    <button
                      type="submit"
                      className="w-full text-left flex items-center gap-2 px-3 py-2 rounded-xl text-xs text-red-500 hover:bg-red-500/10 transition-colors cursor-pointer"
                    >
                      <LogOut className="w-3.5 h-3.5" />
                      <span>Log out</span>
                    </button>
                  </form>
                </div>
              )}
            </div>
          </div>
        </header>

        <main
          className={cn(
            "flex-1 w-full mx-auto",
            pathname.startsWith("/preparation/compiler")
              ? "max-w-[1600px] px-3 sm:px-5 py-3 md:py-4"
              : "max-w-[1440px] px-4 sm:px-6 lg:px-10 py-5 md:py-7"
          )}
        >
          {children}
        </main>
      </div>
    </div>
  );
}
