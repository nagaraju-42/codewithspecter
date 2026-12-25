"use client";

import React, { useMemo, useState } from "react";
import {
  Check,
  Star,
  ChevronDown,
  ChevronUp,
  Copy,
  ExternalLink,
  FileText,
  Search,
  Image as ImageIcon,
  X,
} from "lucide-react";
import { YouTubeIcon } from "@/components/brand/youtube-icon";
import type {
  Collection,
  CollectionSection,
  Difficulty,
  UserItemProgress,
  WorkspaceItem,
} from "@/types/database";
import { cn } from "@/lib/utils";

interface SheetWorkspaceProps {
  collection: Collection;
  sections: CollectionSection[];
  items: WorkspaceItem[];
  initialProgress: Record<string, UserItemProgress>;
  isAdmin?: boolean;
}

const DIFF_COLOR: Record<Difficulty, string> = {
  Easy: "bg-emerald-500/15 text-emerald-500 border-emerald-500/30",
  Beginner: "bg-emerald-500/15 text-emerald-500 border-emerald-500/30",
  Medium: "bg-amber-500/15 text-amber-500 border-amber-500/30",
  Hard: "bg-red-500/15 text-red-500 border-red-500/30",
};

const DIFF_DOT: Record<Difficulty, string> = {
  Easy: "bg-emerald-500",
  Beginner: "bg-emerald-500",
  Medium: "bg-amber-500",
  Hard: "bg-red-500",
};

export function SheetWorkspace({
  collection,
  sections,
  items,
  initialProgress,
  isAdmin,
}: SheetWorkspaceProps) {
  const [progress, setProgress] =
    useState<Record<string, UserItemProgress>>(initialProgress);
  const [filter, setFilter] = useState<
    "All" | "Easy" | "Medium" | "Hard" | "Bookmarked"
  >("All");
  const [search, setSearch] = useState("");
  const [readMore, setReadMore] = useState(false);
  const [expandedItemIds, setExpandedItemIds] = useState<Record<string, boolean>>({});
  const [openSections, setOpenSections] = useState<Record<string, boolean>>(() => {
    const init: Record<string, boolean> = {};
    sections.forEach((s, idx) => {
      init[s.id] = idx < 3;
    });
    return init;
  });
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [noteDrafts, setNoteDrafts] = useState<Record<string, string>>({});
  const [savingNoteId, setSavingNoteId] = useState<string | null>(null);
  const [lightboxUrl, setLightboxUrl] = useState<string | null>(null);

  const counts = useMemo(() => {
    let easy = 0;
    let medium = 0;
    let hard = 0;
    let bookmarked = 0;
    let completed = 0;

    for (const item of items) {
      if (item.difficulty === "Easy" || item.difficulty === "Beginner") easy++;
      else if (item.difficulty === "Medium") medium++;
      else if (item.difficulty === "Hard") hard++;

      const p = progress[item.id];
      if (p?.is_bookmarked) bookmarked++;
      if (p?.is_completed) completed++;
    }

    const pct = items.length > 0 ? Math.round((completed / items.length) * 100) : 0;
    return { total: items.length, easy, medium, hard, bookmarked, completed, pct };
  }, [items, progress]);

  const filteredItems = useMemo(() => {
    const q = search.trim().toLowerCase();
    return items.filter((item) => {
      if (filter === "Easy" && item.difficulty !== "Easy" && item.difficulty !== "Beginner")
        return false;
      if (filter === "Medium" && item.difficulty !== "Medium") return false;
      if (filter === "Hard" && item.difficulty !== "Hard") return false;
      if (filter === "Bookmarked" && !progress[item.id]?.is_bookmarked) return false;

      if (q) {
        const match =
          item.title.toLowerCase().includes(q) ||
          item.episode_label.toLowerCase().includes(q) ||
          item.tags.some((t) => t.toLowerCase().includes(q)) ||
          item.company_tags.some((c) => c.toLowerCase().includes(q));
        if (!match) return false;
      }
      return true;
    });
  }, [items, filter, search, progress]);

  const syncProgress = async (
    itemId: string,
    patch: { isCompleted?: boolean; isBookmarked?: boolean; personalNote?: string }
  ) => {
    const current = progress[itemId] ?? {
      item_id: itemId,
      is_completed: false,
      is_bookmarked: false,
      personal_note: "",
      completed_at: null,
    };

    const optimistic: UserItemProgress = {
      ...current,
      is_completed: patch.isCompleted ?? current.is_completed,
      is_bookmarked: patch.isBookmarked ?? current.is_bookmarked,
      personal_note: patch.personalNote ?? current.personal_note,
      completed_at:
        (patch.isCompleted ?? current.is_completed)
          ? current.completed_at ?? new Date().toISOString()
          : null,
    };

    setProgress((prev) => ({ ...prev, [itemId]: optimistic }));

    await fetch("/api/progress", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ itemId, ...patch }),
    }).catch(() => {});
  };

  const handleCopyCode = async (id: string, code: string) => {
    await navigator.clipboard.writeText(code);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 1600);
  };

  const handleSaveNote = async (itemId: string) => {
    setSavingNoteId(itemId);
    const val = noteDrafts[itemId] ?? progress[itemId]?.personal_note ?? "";
    await syncProgress(itemId, { personalNote: val });
    setSavingNoteId(null);
  };

  const radius = 26;
  const circumference = 2 * Math.PI * radius;
  const strokeOffset = circumference - (counts.pct / 100) * circumference;

  const renderItemRow = (item: WorkspaceItem, indexNum: number) => {
    const p = progress[item.id];
    const isCompleted = Boolean(p?.is_completed);
    const isBookmarked = Boolean(p?.is_bookmarked);
    const isExpanded = Boolean(expandedItemIds[item.id]);
    const noteValue =
      noteDrafts[item.id] !== undefined ? noteDrafts[item.id] : p?.personal_note ?? "";

    return (
      <div
        key={item.id}
        className="border-b last:border-b-0 border-zinc-200 dark:border-zinc-800/80 transition-colors"
      >
        <div className="flex flex-wrap sm:flex-nowrap items-center justify-between gap-3 px-4 py-3.5 hover:bg-zinc-100/60 dark:hover:bg-zinc-900/40">
          <div className="flex items-center gap-3 min-w-0 flex-1">
            <button
              type="button"
              onClick={() => syncProgress(item.id, { isCompleted: !isCompleted })}
              aria-label={`Mark ${item.title} completed`}
              className={cn(
                "w-5 h-5 rounded-md border flex items-center justify-center shrink-0 transition-colors cursor-pointer",
                isCompleted
                  ? "bg-emerald-500 border-emerald-500 text-white"
                  : "border-zinc-300 dark:border-zinc-700 hover:border-zinc-500"
              )}
            >
              {isCompleted && <Check className="w-3.5 h-3.5 stroke-[3]" />}
            </button>

            <button
              type="button"
              onClick={() =>
                setExpandedItemIds((prev) => ({ ...prev, [item.id]: !prev[item.id] }))
              }
              className="flex items-center gap-2.5 text-left min-w-0 flex-1 cursor-pointer"
            >
              <span className="text-xs text-zinc-400 font-mono shrink-0">
                {indexNum}.
              </span>
              {item.episode_label && (
                <span className="px-2 py-0.5 rounded-md bg-[#6C47FF]/15 text-[#6C47FF] text-[11px] font-semibold shrink-0">
                  {item.episode_label}
                </span>
              )}
              <span
                className={cn(
                  "text-sm font-medium truncate",
                  isCompleted && "line-through text-zinc-400 dark:text-zinc-500"
                )}
              >
                {item.title}
              </span>
            </button>
          </div>

          <div className="flex items-center gap-2.5 shrink-0 ml-8 sm:ml-0">
            {item.practice_url && (
              <a
                href={item.practice_url}
                target="_blank"
                rel="noopener noreferrer"
                title={item.practice_platform || "Practice Problem"}
                className="inline-flex items-center gap-1 px-2 py-1 rounded-md border border-zinc-200 dark:border-zinc-800 text-[11px] text-zinc-600 dark:text-zinc-300 hover:border-zinc-400"
              >
                <ExternalLink className="w-3 h-3" />
                <span className="hidden md:inline">
                  {item.practice_platform || "Practice"}
                </span>
              </a>
            )}

            {item.youtube_url && (
              <a
                href={item.youtube_url}
                target="_blank"
                rel="noopener noreferrer"
                title="Watch video explanation"
                className="p-1.5 rounded-lg bg-red-500/10 text-red-500 hover:bg-red-500/20 transition-colors"
              >
                <YouTubeIcon className="w-4 h-4" />
              </a>
            )}

            <button
              type="button"
              onClick={() => syncProgress(item.id, { isBookmarked: !isBookmarked })}
              aria-label="Bookmark for revision"
              className="p-1.5 rounded-lg hover:bg-zinc-200/70 dark:hover:bg-zinc-800 transition-colors cursor-pointer"
            >
              <Star
                className={cn(
                  "w-4 h-4",
                  isBookmarked
                    ? "fill-amber-400 text-amber-400"
                    : "text-zinc-400 dark:text-zinc-600"
                )}
              />
            </button>

            <span
              title={item.difficulty}
              className={cn(
                "w-2.5 h-2.5 rounded-full shrink-0",
                DIFF_DOT[item.difficulty]
              )}
            />

            <button
              type="button"
              onClick={() =>
                setExpandedItemIds((prev) => ({ ...prev, [item.id]: !prev[item.id] }))
              }
              aria-label="Expand solution"
              className="p-1.5 rounded-lg text-zinc-400 hover:text-black dark:hover:text-white cursor-pointer"
            >
              {isExpanded ? (
                <ChevronUp className="w-4 h-4" />
              ) : (
                <ChevronDown className="w-4 h-4" />
              )}
            </button>
          </div>
        </div>

        {/* Inline Expanded Answer / Java Code / Whiteboard Panel (hynts.in style) */}
        {isExpanded && (
          <div className="px-4 pb-5 pt-2 bg-zinc-50/70 dark:bg-[#0D0D10] border-t border-zinc-200/70 dark:border-zinc-800/60 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2 text-[11px] font-semibold uppercase tracking-wider text-zinc-500">
                <span>SOLUTION &amp; EXPLANATION</span>
                <span
                  className={cn(
                    "px-2 py-0.5 rounded-full border normal-case",
                    DIFF_COLOR[item.difficulty]
                  )}
                >
                  {item.difficulty}
                </span>
                {item.time_complexity && (
                  <span className="px-2 py-0.5 rounded-md border border-zinc-200 dark:border-zinc-800 font-mono normal-case">
                    Time: {item.time_complexity}
                  </span>
                )}
                {item.space_complexity && (
                  <span className="px-2 py-0.5 rounded-md border border-zinc-200 dark:border-zinc-800 font-mono normal-case">
                    Space: {item.space_complexity}
                  </span>
                )}
              </div>

              {item.article_url && (
                <a
                  href={item.article_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-xs text-[#6C47FF] hover:underline"
                >
                  <FileText className="w-3.5 h-3.5" />
                  <span>Reference Article</span>
                </a>
              )}
            </div>

            {item.problem_statement && (
              <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 p-4 text-sm text-zinc-700 dark:text-zinc-300 whitespace-pre-wrap leading-relaxed">
                {item.problem_statement}
              </div>
            )}

            {item.answer_markdown && (
              <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 p-4 font-mono text-xs md:text-sm text-zinc-800 dark:text-zinc-200 whitespace-pre-wrap leading-relaxed">
                {item.answer_markdown}
              </div>
            )}

            {item.code_snippet && (
              <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-950 text-zinc-100 overflow-hidden">
                <div className="flex items-center justify-between px-4 py-2 border-b border-zinc-800 text-xs text-zinc-400">
                  <span className="font-mono uppercase">
                    {item.code_language || "java"}
                  </span>
                  <button
                    type="button"
                    onClick={() => handleCopyCode(item.id, item.code_snippet)}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md hover:bg-zinc-800 text-zinc-300 transition-colors cursor-pointer"
                  >
                    {copiedId === item.id ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-emerald-400" />
                        <span className="text-emerald-400">Copied</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" />
                        <span>Copy Code</span>
                      </>
                    )}
                  </button>
                </div>
                <pre className="p-4 overflow-x-auto font-mono text-xs md:text-sm leading-relaxed">
                  <code>{item.code_snippet}</code>
                </pre>
              </div>
            )}

            {item.whiteboard_image_url && (
              <div>
                <button
                  type="button"
                  onClick={() => setLightboxUrl(item.whiteboard_image_url)}
                  className="inline-flex items-center gap-2 px-3 py-2 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 text-xs font-medium hover:border-[#6C47FF] transition-colors cursor-pointer"
                >
                  <ImageIcon className="w-4 h-4 text-[#6C47FF]" />
                  <span>View Baraa Whiteboard Diagram</span>
                </button>
              </div>
            )}

            {/* Personal Revision Note */}
            <div className="pt-2 border-t border-zinc-200 dark:border-zinc-800/70">
              <label className="block text-[11px] font-semibold uppercase tracking-wider text-zinc-500 mb-1.5">
                My Revision Note
              </label>
              <div className="flex flex-col sm:flex-row gap-2">
                <textarea
                  rows={2}
                  value={noteValue}
                  onChange={(e) =>
                    setNoteDrafts((prev) => ({ ...prev, [item.id]: e.target.value }))
                  }
                  placeholder="Write a quick reminder or edge case for revision..."
                  className="flex-1 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 px-3 py-2 text-xs focus:outline-none focus:border-[#6C47FF]"
                />
                <button
                  type="button"
                  onClick={() => handleSaveNote(item.id)}
                  disabled={savingNoteId === item.id}
                  className="px-4 py-2 rounded-xl bg-black dark:bg-white text-white dark:text-black text-xs font-semibold hover:opacity-90 transition-opacity self-start cursor-pointer"
                >
                  {savingNoteId === item.id ? "Saving..." : "Save Note"}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  };

  const rootSections = sections.filter((s) => !s.parent_section_id);
  const unsectionedItems = filteredItems.filter((i) => !i.section_id);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h1 className="text-2xl md:text-4xl font-bold tracking-tight">
            {collection.title}
          </h1>
          {isAdmin && (
            <a
              href={`/admin?collection=${collection.id}`}
              className="px-3.5 py-1.5 rounded-full border border-[#FF6000]/40 text-[#FF6000] text-xs font-semibold hover:bg-[#FF6000]/10"
            >
              + Add Items in Admin
            </a>
          )}
        </div>

        {collection.description && (
          <div className="text-sm text-zinc-600 dark:text-zinc-400 max-w-3xl leading-relaxed">
            <p className={cn(!readMore && "line-clamp-2")}>{collection.description}</p>
            {collection.description.length > 140 && (
              <button
                type="button"
                onClick={() => setReadMore((r) => !r)}
                className="text-xs text-[#6C47FF] font-semibold mt-1 cursor-pointer"
              >
                {readMore ? "Show Less" : "Read More"}
              </button>
            )}
          </div>
        )}

        <div className="flex flex-wrap items-center gap-3 text-xs">
          <span className="text-zinc-500">
            Total Questions:{" "}
            <strong className="text-black dark:text-white">{counts.total}</strong>
          </span>
          <span className="text-zinc-500">Difficulty Levels:</span>
          <span className="px-2.5 py-0.5 rounded-full border border-emerald-500/30 bg-emerald-500/10 text-emerald-500 font-medium">
            Easy
          </span>
          <span className="px-2.5 py-0.5 rounded-full border border-amber-500/30 bg-amber-500/10 text-amber-500 font-medium">
            Medium
          </span>
          <span className="px-2.5 py-0.5 rounded-full border border-red-500/30 bg-red-500/10 text-red-500 font-medium">
            Hard
          </span>
        </div>
      </div>

      {/* Circular Donut Progress Card (exact hynts.in match) */}
      <div className="rounded-2xl border border-zinc-200 dark:border-zinc-800/90 bg-white dark:bg-zinc-950 p-5 flex items-center gap-5 shadow-xs">
        <div className="relative w-16 h-16 shrink-0 flex items-center justify-center">
          <svg className="w-16 h-16 -rotate-90" viewBox="0 0 64 64">
            <circle
              cx="32"
              cy="32"
              r={radius}
              strokeWidth="6"
              fill="none"
              className="stroke-zinc-200 dark:stroke-zinc-800"
            />
            <circle
              cx="32"
              cy="32"
              r={radius}
              strokeWidth="6"
              fill="none"
              strokeLinecap="round"
              strokeDasharray={circumference}
              strokeDashoffset={strokeOffset}
              className="stroke-[#FF6000] transition-all duration-300"
            />
          </svg>
          <span className="absolute text-xs font-bold">{counts.pct}%</span>
        </div>
        <div>
          <p className="text-sm font-semibold">Overall Progress</p>
          <p className="text-xs text-zinc-500 mt-0.5">
            {counts.completed}/{counts.total} completed
          </p>
        </div>
      </div>

      {/* Filter Pills + Search */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="inline-flex flex-wrap items-center gap-1.5 rounded-full border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 p-1.5">
          {(
            [
              ["All", counts.total],
              ["Easy", counts.easy],
              ["Medium", counts.medium],
              ["Hard", counts.hard],
              ["Bookmarked", counts.bookmarked],
            ] as const
          ).map(([label, cnt]) => {
            const active = filter === label;
            return (
              <button
                key={label}
                type="button"
                onClick={() => setFilter(label)}
                className={cn(
                  "inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-xs font-medium transition-all cursor-pointer",
                  active
                    ? "border border-black dark:border-white bg-zinc-100 dark:bg-zinc-800 text-black dark:text-white font-semibold"
                    : "text-zinc-500 hover:text-black dark:hover:text-white"
                )}
              >
                <span>{label}</span>
                <span className="px-1.5 py-0.5 rounded-full bg-zinc-200/80 dark:bg-zinc-900 text-[10px]">
                  {cnt}
                </span>
              </button>
            );
          })}
        </div>

        <div className="relative w-full md:w-72">
          <Search className="w-4 h-4 text-zinc-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search problems or tags..."
            className="w-full pl-9 pr-4 py-2 rounded-full border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 text-xs focus:outline-none focus:border-[#6C47FF]"
          />
        </div>
      </div>

      {/* Content List / Accordions */}
      {items.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-zinc-300 dark:border-zinc-800 p-10 text-center space-y-2">
          <p className="text-sm font-semibold">No items published in this sheet yet</p>
          <p className="text-xs text-zinc-500">
            Problems, code implementations, and video links uploaded from the Admin CMS
            appear here immediately.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {rootSections.map((section) => {
            const childSections = sections.filter(
              (s) => s.parent_section_id === section.id
            );
            const directItems = filteredItems.filter((i) => i.section_id === section.id);
            const childIds = new Set(childSections.map((c) => c.id));
            const sectionAllItems = filteredItems.filter(
              (i) => i.section_id === section.id || (i.section_id && childIds.has(i.section_id))
            );
            const doneCount = sectionAllItems.filter(
              (i) => progress[i.id]?.is_completed
            ).length;
            const secPct =
              sectionAllItems.length > 0
                ? Math.round((doneCount / sectionAllItems.length) * 100)
                : 0;
            const isOpen = Boolean(openSections[section.id]);

            return (
              <div
                key={section.id}
                className="rounded-2xl border border-zinc-200 dark:border-zinc-800/90 bg-white dark:bg-zinc-950 overflow-hidden"
              >
                <button
                  type="button"
                  onClick={() =>
                    setOpenSections((prev) => ({
                      ...prev,
                      [section.id]: !prev[section.id],
                    }))
                  }
                  className="w-full px-5 py-4 flex items-center justify-between gap-4 hover:bg-zinc-50 dark:hover:bg-zinc-900/30 transition-colors cursor-pointer"
                >
                  <div className="text-left min-w-0">
                    <h2 className="text-sm md:text-base font-bold truncate">
                      {section.title}
                    </h2>
                    {section.description && (
                      <p className="text-xs text-zinc-500 mt-0.5 truncate">
                        {section.description}
                      </p>
                    )}
                  </div>

                  <div className="flex items-center gap-4 shrink-0">
                    <div className="hidden sm:flex items-center gap-2">
                      <div className="w-24 h-1.5 rounded-full bg-zinc-200 dark:bg-zinc-800 overflow-hidden">
                        <div
                          className="h-full bg-[#FF6000] transition-all"
                          style={{ width: `${secPct}%` }}
                        />
                      </div>
                      <span className="text-xs text-zinc-500 font-mono">
                        {doneCount}/{sectionAllItems.length}
                      </span>
                    </div>
                    {isOpen ? (
                      <ChevronUp className="w-4 h-4 text-zinc-400" />
                    ) : (
                      <ChevronDown className="w-4 h-4 text-zinc-400" />
                    )}
                  </div>
                </button>

                {isOpen && (
                  <div className="border-t border-zinc-200 dark:border-zinc-800/80">
                    {directItems.map((item, idx) => renderItemRow(item, idx + 1))}

                    {childSections.map((sub) => {
                      const subItems = filteredItems.filter(
                        (i) => i.section_id === sub.id
                      );
                      if (subItems.length === 0) return null;
                      return (
                        <div
                          key={sub.id}
                          className="border-t border-zinc-200 dark:border-zinc-800/80"
                        >
                          <div className="px-4 py-2.5 bg-zinc-100/70 dark:bg-zinc-900/50 text-xs font-semibold text-zinc-600 dark:text-zinc-300">
                            {sub.title}
                          </div>
                          {subItems.map((item, idx) => renderItemRow(item, idx + 1))}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}

          {unsectionedItems.length > 0 && (
            <div className="rounded-2xl border border-zinc-200 dark:border-zinc-800/90 bg-white dark:bg-zinc-950 overflow-hidden">
              {unsectionedItems.map((item, idx) => renderItemRow(item, idx + 1))}
            </div>
          )}
        </div>
      )}

      {/* Whiteboard Diagram Lightbox */}
      {lightboxUrl && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <div className="relative max-w-5xl w-full rounded-2xl bg-white p-3">
            <button
              type="button"
              onClick={() => setLightboxUrl(null)}
              aria-label="Close diagram preview"
              className="absolute top-3 right-3 p-2 rounded-full bg-black text-white cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={lightboxUrl}
              alt="Whiteboard diagram"
              className="w-full h-auto max-h-[82vh] object-contain rounded-xl"
            />
          </div>
        </div>
      )}
    </div>
  );
}
