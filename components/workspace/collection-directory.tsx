"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { Search, AlignLeft, ArrowUpRight, Code2 } from "lucide-react";
import type { Collection } from "@/types/database";

interface CollectionDirectoryProps {
  title: string;
  subtitle: string;
  basePath: string;
  collections: (Collection & { item_count: number })[];
  searchable?: boolean;
  searchPlaceholder?: string;
  itemLabel?: string;
  isAdmin?: boolean;
}

const BANNER_THEMES = [
  {
    bg: "from-[#22070A] via-[#130912] to-[#0A0A0F]",
    glow: "bg-red-600/30",
    pill: "bg-red-600 text-white",
    accent: "text-amber-300",
  },
  {
    bg: "from-[#09152E] via-[#0B0F1F] to-[#09090E]",
    glow: "bg-blue-500/30",
    pill: "bg-blue-600 text-white",
    accent: "text-sky-300",
  },
  {
    bg: "from-[#241306] via-[#150D09] to-[#09090D]",
    glow: "bg-orange-500/30",
    pill: "bg-orange-600 text-white",
    accent: "text-amber-300",
  },
  {
    bg: "from-[#121622] via-[#0D1017] to-[#09090D]",
    glow: "bg-zinc-400/20",
    pill: "bg-zinc-700 text-white",
    accent: "text-zinc-300",
  },
  {
    bg: "from-[#1F1108] via-[#140B10] to-[#0A0A0F]",
    glow: "bg-amber-500/25",
    pill: "bg-red-600 text-white",
    accent: "text-orange-300",
  },
  {
    bg: "from-[#061D12] via-[#091410] to-[#09090D]",
    glow: "bg-emerald-500/25",
    pill: "bg-emerald-600 text-white",
    accent: "text-emerald-300",
  },
  {
    bg: "from-[#16181F] via-[#101218] to-[#09090D]",
    glow: "bg-[#6C47FF]/25",
    pill: "bg-[#6C47FF] text-white",
    accent: "text-violet-300",
  },
];

function splitSheetTitle(
  title: string,
  isYoutubeSeries = false
): { head: string; badgeWord: string } {
  const cleaned = title.trim();
  if (isYoutubeSeries) {
    return { head: cleaned, badgeWord: "YOUTUBE SERIES" };
  }
  const match = cleaned.match(/^(.*?)\s+(DSA\s+Sheet.*)$/i);
  if (match && match[1]) {
    return { head: match[1], badgeWord: match[2] };
  }
  const words = cleaned.split(/\s+/);
  return {
    head: words.slice(0, 2).join(" "),
    badgeWord: words.slice(2).join(" ") || "DSA SHEET",
  };
}

function DefaultSheetBanner({
  title,
  badge,
  isYoutubeSeries,
  idx,
}: {
  title: string;
  badge: string;
  isYoutubeSeries: boolean;
  idx: number;
}) {
  const palette = BANNER_THEMES[idx % BANNER_THEMES.length];
  const { head, badgeWord } = splitSheetTitle(title, isYoutubeSeries);
  return (
    <div
      className={`aspect-video w-full relative overflow-hidden bg-gradient-to-br ${palette.bg} border-b border-zinc-200 dark:border-zinc-800/90 flex flex-col justify-between p-5 select-none`}
    >
      {/* Subtle circuit/grid backdrop without third-party photos */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-20"
        style={{
          backgroundImage:
            "linear-gradient(to right, rgba(255,255,255,0.12) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.12) 1px, transparent 1px)",
          backgroundSize: "28px 28px",
        }}
      />
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute -right-10 -top-10 w-44 h-44 rounded-full blur-3xl ${palette.glow}`}
      />

      <div className="relative z-10 flex items-center justify-between">
        <span className="inline-flex items-center gap-1.5 text-[11px] font-mono uppercase tracking-widest text-zinc-300/80">
          <Code2 className="w-3.5 h-3.5 text-white/80" />
          <span>{badge || "CodeWithSpecter"}</span>
        </span>
        <span className="text-[10px] font-mono uppercase tracking-wider px-2 py-0.5 rounded-full border border-white/15 bg-white/5 text-zinc-200">
          Roadmap
        </span>
      </div>

      <div className="relative z-10 my-auto py-2">
        <div className="text-lg md:text-xl font-extrabold tracking-tight text-white uppercase leading-tight">
          {head}
        </div>
        <div className="mt-2 inline-flex">
          <span
            className={`px-3 py-1 rounded-md text-xs md:text-sm font-extrabold uppercase tracking-wide shadow-md ${palette.pill}`}
          >
            {badgeWord}
          </span>
        </div>
        <p className={`mt-2.5 text-[11px] font-medium ${palette.accent}`}>
          {isYoutubeSeries
            ? "YouTube Episodes · Drive Notes · Progress Sync"
            : "Practice Links · Revision Notes · Progress Sync"}
        </p>
      </div>
    </div>
  );
}

export function CollectionDirectory({
  title,
  subtitle,
  basePath,
  collections,
  searchable = true,
  searchPlaceholder = "Search topics, sheets, or tracks...",
  itemLabel = "Problems",
  isAdmin = false,
}: CollectionDirectoryProps) {
  const [query, setQuery] = useState("");

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return collections;
    return collections.filter(
      (c) =>
        c.title.toLowerCase().includes(q) ||
        c.description.toLowerCase().includes(q) ||
        c.sub_category.toLowerCase().includes(q)
    );
  }, [collections, query]);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">{title}</h1>
          <p className="mt-2 text-sm sm:text-[15px] text-zinc-600 dark:text-zinc-400 max-w-2xl">
            {subtitle}
          </p>
        </div>

        {isAdmin && (
          <Link
            href="/admin"
            className="px-3.5 py-1.5 rounded-full border border-[#FF6000]/40 text-[#FF6000] text-xs font-semibold hover:bg-[#FF6000]/10 transition-colors"
          >
            + Manage Sheets in Admin
          </Link>
        )}
      </div>

      {searchable && collections.length > 3 && (
        <div className="relative max-w-xl">
          <Search className="w-4 h-4 text-zinc-400 absolute left-4 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={searchPlaceholder}
            className="w-full pl-11 pr-4 py-3 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111113] text-sm focus:outline-none focus:border-[#6C47FF]"
          />
        </div>
      )}

      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-zinc-300 dark:border-zinc-800 p-10 text-center space-y-2">
          <p className="text-sm font-semibold">Nothing uploaded in this section yet</p>
          <p className="text-xs text-zinc-500">
            Create sheets and add problems from Admin CMS (/admin) to populate this page
            automatically.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
          {filtered.map((col, idx) => (
            <Link
              key={col.id}
              href={`${basePath}/${col.slug}`}
              className="group rounded-2xl border border-zinc-200 dark:border-zinc-800/90 bg-white dark:bg-[#111113] overflow-hidden hover:border-zinc-400 dark:hover:border-zinc-600 transition-all flex flex-col justify-between shadow-xs"
            >
              {col.cover_image_url ? (
                <div className="aspect-video w-full bg-zinc-900 overflow-hidden border-b border-zinc-200 dark:border-zinc-800">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={col.cover_image_url}
                    alt={col.title}
                    className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
                  />
                </div>
              ) : (
                <DefaultSheetBanner
                  title={col.title}
                  badge={col.badge_text}
                  isYoutubeSeries={
                    col.sub_category === "youtube_series" ||
                    col.kind === "youtube_series"
                  }
                  idx={idx}
                />
              )}

              <div>
                <div className="px-5 py-4 flex items-center justify-between gap-2">
                  <h2 className="text-base font-bold text-black dark:text-white group-hover:text-[#6C47FF] transition-colors truncate">
                    {col.title}
                  </h2>
                  <ArrowUpRight className="w-4 h-4 shrink-0 text-zinc-400 group-hover:text-black dark:group-hover:text-white transition-colors" />
                </div>

                <div className="px-5 py-3 border-t border-zinc-200 dark:border-zinc-800/80 flex items-center justify-between text-xs text-zinc-500 dark:text-zinc-400">
                  <span className="inline-flex items-center gap-2">
                    <AlignLeft className="w-3.5 h-3.5" />
                    <span>
                      {col.item_count} {itemLabel}
                    </span>
                  </span>
                  {col.badge_text && (
                    <span className="text-[11px] text-zinc-500">{col.badge_text}</span>
                  )}
                </div>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
