import React from "react";
import Link from "next/link";
import { SpecterLogo } from "@/components/brand/specter-logo";
import { YouTubeIcon } from "@/components/brand/youtube-icon";
import type { SiteSettings } from "@/types/database";

export function MarketingFooter({ settings }: { settings: SiteSettings }) {
  return (
    <footer className="bg-zinc-50 dark:bg-black text-zinc-600 dark:text-zinc-400 border-t border-zinc-200 dark:border-zinc-900 py-10 font-lexend">
      <div className="max-w-6xl mx-auto px-6">
        <div className="flex flex-col md:flex-row items-center justify-between gap-6">
          <Link href="/">
            <SpecterLogo />
          </Link>

          <nav className="flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-xs md:text-sm">
            <Link
              href="/preparation"
              className="hover:text-black dark:hover:text-white transition-colors"
            >
              Workspace
            </Link>
            <span className="text-zinc-300 dark:text-zinc-800">|</span>
            <Link
              href="/preparation/planly"
              className="hover:text-black dark:hover:text-white transition-colors"
            >
              Planly
            </Link>
            <span className="text-zinc-300 dark:text-zinc-800">|</span>
            <Link
              href="/preparation/dsa-sheets"
              className="hover:text-black dark:hover:text-white transition-colors"
            >
              Sheets
            </Link>
            <span className="text-zinc-300 dark:text-zinc-800">|</span>
            <Link
              href="/preparation/notes"
              className="hover:text-black dark:hover:text-white transition-colors"
            >
              Cool Notes
            </Link>
            <span className="text-zinc-300 dark:text-zinc-800">|</span>
            <a
              href={settings.youtube_url}
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-black dark:hover:text-white transition-colors"
            >
              Java YouTube Series
            </a>
          </nav>

          <div className="flex items-center gap-3">
            <a
              href={settings.youtube_url}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="YouTube Channel"
              className="w-9 h-9 rounded-full border border-zinc-200 dark:border-zinc-800 flex items-center justify-center hover:border-zinc-400 dark:hover:border-zinc-600 transition-colors"
            >
              <YouTubeIcon className="w-4 h-4 text-red-500" />
            </a>
          </div>
        </div>

        <div className="mt-8 pt-6 border-t border-zinc-200/70 dark:border-zinc-900 text-center text-xs text-zinc-500">
          {settings.footer_tagline || "CodeWithSpecter — Java Series & Coding Vault"}
        </div>
      </div>
    </footer>
  );
}
