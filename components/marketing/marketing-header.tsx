"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  Home,
  BookOpen,
  LayoutGrid,
  Sun,
  Moon,
  Menu,
  X,
  LogOut,
  ShieldCheck,
  ChevronDown,
  ArrowRight,
} from "lucide-react";
import { useTheme } from "@/components/providers/theme-provider";
import { SpecterLogo } from "@/components/brand/specter-logo";
import { YouTubeIcon } from "@/components/brand/youtube-icon";
import type { SessionUser } from "@/lib/auth/session";
import type { SiteSettings } from "@/types/database";
import { cn } from "@/lib/utils";

interface MarketingHeaderProps {
  user: SessionUser | null;
  settings: SiteSettings;
}

export function MarketingHeader({
  user: initialUser,
  settings,
}: MarketingHeaderProps) {
  const { theme, toggleTheme } = useTheme();
  const [hydratedUser, setHydratedUser] = useState<SessionUser | null>(initialUser);
  const user = initialUser ?? hydratedUser;
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    if (initialUser) return;
    if (typeof document === "undefined" || !document.cookie.includes("sb-")) {
      return;
    }
    let cancelled = false;
    fetch("/api/auth/me")
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (!cancelled && data?.user) {
          setHydratedUser(data.user as SessionUser);
        }
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [initialUser]);

  useEffect(() => {
    const onScroll = () => {
      const y = window.scrollY || document.documentElement.scrollTop || 0;
      setScrolled(y > 12);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    document.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      document.removeEventListener("scroll", onScroll);
    };
  }, []);

  const initials = (user?.fullName || "S")
    .split(" ")
    .map((s) => s[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  return (
    <>
      <header
        className={cn(
          "fixed left-1/2 -translate-x-1/2 w-[calc(100%-1rem)] md:w-[calc(100%-2rem)] max-w-6xl z-50 transition-[top,background-color,border-color,box-shadow,padding] duration-150 rounded-full px-5 md:px-6",
          scrolled
            ? "top-4 border border-gray-200 dark:border-zinc-800 bg-white/95 dark:bg-zinc-950/95 backdrop-blur-lg shadow-lg py-2.5"
            : "top-2 border border-transparent bg-white/0 dark:bg-black/0 py-4"
        )}
      >
        <div className="flex items-center justify-between gap-4">
          <Link href="/" className="shrink-0" aria-label={settings.brand_name}>
            <SpecterLogo />
          </Link>

          <nav className="hidden md:flex items-center gap-7 text-sm font-medium">
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 text-[#6C47FF] font-semibold transition-colors"
            >
              <Home className="w-4 h-4" />
              <span>Home</span>
            </Link>
            <Link
              href="/courses"
              className="inline-flex items-center gap-1.5 text-zinc-600 hover:text-black dark:text-zinc-300 dark:hover:text-white transition-colors"
            >
              <BookOpen className="w-4 h-4" />
              <span>Courses</span>
            </Link>
            <Link
              href="/preparation"
              className="inline-flex items-center gap-1.5 text-zinc-600 hover:text-black dark:text-zinc-300 dark:hover:text-white transition-colors"
            >
              <LayoutGrid className="w-4 h-4" />
              <span>Preparation</span>
            </Link>
            <a
              href={settings.community_url || settings.youtube_url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 text-zinc-600 hover:text-black dark:text-zinc-300 dark:hover:text-white transition-colors"
            >
              <YouTubeIcon className="w-4 h-4 text-red-500" />
              <span>{settings.community_label || "YouTube Series"}</span>
            </a>
            {user?.isAdmin && (
              <Link
                href="/admin"
                className="inline-flex items-center gap-1.5 text-[#FF6000] font-semibold hover:opacity-80 transition-opacity"
              >
                <ShieldCheck className="w-4 h-4" />
                <span>Admin</span>
              </Link>
            )}
          </nav>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={toggleTheme}
              aria-label="Toggle theme"
              className="w-10 h-10 rounded-full border border-gray-200 dark:border-zinc-800 bg-white/80 dark:bg-zinc-900/80 flex items-center justify-center shadow-sm hover:border-zinc-400 dark:hover:border-zinc-600 transition-colors cursor-pointer"
            >
              {theme === "dark" ? (
                <Sun className="w-4 h-4 text-zinc-200" />
              ) : (
                <Moon className="w-4 h-4 text-zinc-800" />
              )}
            </button>

            {user ? (
              <div className="relative hidden md:block">
                <button
                  type="button"
                  onClick={() => setMenuOpen((prev) => !prev)}
                  className="inline-flex items-center gap-2 rounded-full pl-1.5 pr-3 py-1 border border-gray-200 dark:border-zinc-800 bg-white/90 dark:bg-zinc-900/90 hover:border-zinc-400 dark:hover:border-zinc-600 transition-colors cursor-pointer"
                >
                  {user.avatarUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={user.avatarUrl}
                      alt={user.fullName}
                      className="w-7 h-7 rounded-full object-cover"
                    />
                  ) : (
                    <span className="w-7 h-7 rounded-full bg-gradient-to-br from-[#6C47FF] to-fuchsia-500 text-white text-xs font-bold flex items-center justify-center">
                      {initials}
                    </span>
                  )}
                  <span className="text-xs font-medium max-w-[110px] truncate">
                    {user.fullName}
                  </span>
                  <ChevronDown className="w-3.5 h-3.5 text-zinc-400" />
                </button>

                {menuOpen && (
                  <div
                    onMouseLeave={() => setMenuOpen(false)}
                    className="absolute right-0 mt-2 w-60 rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 shadow-2xl p-2 z-50"
                  >
                    <div className="px-3 py-2 border-b border-zinc-200 dark:border-zinc-800/80 mb-1">
                      <p className="text-sm font-semibold truncate">{user.fullName}</p>
                      <p className="text-xs text-zinc-500 dark:text-zinc-400 truncate">
                        {user.email}
                      </p>
                    </div>
                    <Link
                      href="/preparation/dsa-sheets"
                      onClick={() => setMenuOpen(false)}
                      className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-sm hover:bg-zinc-100 dark:hover:bg-zinc-900 transition-colors"
                    >
                      <LayoutGrid className="w-4 h-4 text-[#6C47FF]" />
                      <span>DSA &amp; SQL Sheets</span>
                    </Link>
                    {user.isAdmin && (
                      <Link
                        href="/admin"
                        onClick={() => setMenuOpen(false)}
                        className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-sm hover:bg-zinc-100 dark:hover:bg-zinc-900 transition-colors"
                      >
                        <ShieldCheck className="w-4 h-4 text-[#FF6000]" />
                        <span>Admin CMS</span>
                      </Link>
                    )}
                    <form action="/auth/signout" method="post">
                      <button
                        type="submit"
                        className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-sm text-red-500 hover:bg-red-500/10 transition-colors cursor-pointer"
                      >
                        <LogOut className="w-4 h-4" />
                        <span>Log out</span>
                      </button>
                    </form>
                  </div>
                )}
              </div>
            ) : (
              <Link
                href="/signin"
                className="hidden md:inline-flex items-center gap-2 rounded-full px-5 py-2 text-xs font-bold bg-black text-white dark:bg-white dark:text-black border border-black dark:border-white hover:scale-[1.02] transition-transform"
              >
                <span>Get Started</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            )}

            <button
              type="button"
              onClick={() => setMobileOpen((prev) => !prev)}
              aria-label="Open menu"
              className="md:hidden w-10 h-10 rounded-full border border-gray-200 dark:border-zinc-800 flex items-center justify-center"
            >
              {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>
      </header>

      {mobileOpen && (
        <div className="fixed inset-0 z-40 bg-white/95 dark:bg-black/95 backdrop-blur-lg pt-24 px-6 md:hidden">
          <div className="flex flex-col gap-3 max-w-md mx-auto">
            <Link
              href="/"
              onClick={() => setMobileOpen(false)}
              className="flex items-center gap-3 px-4 py-3.5 rounded-2xl border border-zinc-200 dark:border-zinc-800 font-semibold text-[#6C47FF]"
            >
              <Home className="w-5 h-5" />
              <span>Home</span>
            </Link>
            <Link
              href="/courses"
              onClick={() => setMobileOpen(false)}
              className="flex items-center gap-3 px-4 py-3.5 rounded-2xl border border-zinc-200 dark:border-zinc-800 font-medium"
            >
              <BookOpen className="w-5 h-5" />
              <span>Courses &amp; Sheets</span>
            </Link>
            <Link
              href="/preparation"
              onClick={() => setMobileOpen(false)}
              className="flex items-center gap-3 px-4 py-3.5 rounded-2xl border border-zinc-200 dark:border-zinc-800 font-medium"
            >
              <LayoutGrid className="w-5 h-5" />
              <span>Preparation Workspace</span>
            </Link>
            <a
              href={settings.youtube_url}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => setMobileOpen(false)}
              className="flex items-center gap-3 px-4 py-3.5 rounded-2xl border border-zinc-200 dark:border-zinc-800 font-medium"
            >
              <YouTubeIcon className="w-5 h-5 text-red-500" />
              <span>{settings.community_label || "YouTube Series"}</span>
            </a>
            {user?.isAdmin && (
              <Link
                href="/admin"
                onClick={() => setMobileOpen(false)}
                className="flex items-center gap-3 px-4 py-3.5 rounded-2xl border border-[#FF6000]/40 font-semibold text-[#FF6000]"
              >
                <ShieldCheck className="w-5 h-5" />
                <span>Admin CMS</span>
              </Link>
            )}
            {user ? (
              <form action="/auth/signout" method="post" className="mt-2">
                <button
                  type="submit"
                  className="w-full flex items-center justify-center gap-2 px-5 py-3.5 rounded-full border border-red-500/40 text-red-500 font-semibold"
                >
                  <LogOut className="w-4 h-4" />
                  <span>Log out ({user.fullName})</span>
                </button>
              </form>
            ) : (
              <Link
                href="/signin"
                onClick={() => setMobileOpen(false)}
                className="mt-2 flex items-center justify-center gap-2 px-6 py-4 rounded-full bg-black text-white dark:bg-white dark:text-black font-bold"
              >
                <span>Get Started for Free</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            )}
          </div>
        </div>
      )}
    </>
  );
}
