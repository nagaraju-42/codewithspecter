"use client";

import React, { useEffect, useMemo, useState } from "react";
import {
  Check,
  Star,
  ChevronDown,
  ChevronUp,
  ChevronLeft,
  ChevronRight,
  Copy,
  ExternalLink,
  FileText,
  Search,
  Image as ImageIcon,
  X,
  Gamepad2,
  Sparkles,
  Lightbulb,
  Terminal,
  RotateCw,
  Layers,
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

const DIFF_PILL: Record<Difficulty, string> = {
  Easy: "bg-emerald-500/15 text-emerald-500 border-emerald-500/30",
  Beginner: "bg-emerald-500/15 text-emerald-500 border-emerald-500/30",
  Medium: "bg-amber-500/15 text-amber-500 border-amber-500/30",
  Hard: "bg-red-500/15 text-red-500 border-red-500/30",
};

const DIFF_TEXT: Record<Difficulty, string> = {
  Easy: "text-emerald-500 dark:text-emerald-400",
  Beginner: "text-emerald-500 dark:text-emerald-400",
  Medium: "text-amber-500 dark:text-amber-400",
  Hard: "text-red-500 dark:text-red-400",
};

interface ParsedGameQuest {
  isGameQuest: boolean;
  zone: string;
  story: string;
  mission: string;
  rules: string;
  hint: string;
  input: string;
  output: string;
}

function parseGameQuest(statement: string): ParsedGameQuest {
  const empty: ParsedGameQuest = {
    isGameQuest: false,
    zone: "",
    story: "",
    mission: "",
    rules: "",
    hint: "",
    input: "",
    output: "",
  };
  if (!statement || (!statement.includes("[INPUT]") && !statement.includes("[OUTPUT]"))) {
    return empty;
  }

  const extractTag = (tag: string, inline = false) => {
    const regex = inline
      ? new RegExp(`\\[${tag}\\]\\s*(.+)`, "m")
      : new RegExp(
          `\\[${tag}\\]\\s*([\\s\\S]*?)(?=\\n\\s*\\[(?:ZONE|STORY|MISSION|RULES|HINT|INPUT|OUTPUT)\\]|$)`,
          "m"
        );
    const match = statement.match(regex);
    return match ? match[1].trim() : "";
  };

  return {
    isGameQuest: true,
    zone: extractTag("ZONE", true),
    story: extractTag("STORY"),
    mission: extractTag("MISSION"),
    rules: extractTag("RULES"),
    hint: extractTag("HINT"),
    input: extractTag("INPUT"),
    output: extractTag("OUTPUT"),
  };
}

function renderInlineCodeText(text: string) {
  const parts = text.split(/(`[^`]+`)/g);
  return parts.map((part, idx) => {
    if (part.startsWith("`") && part.endsWith("`") && part.length > 2) {
      return (
        <code
          key={idx}
          className="px-1.5 py-0.5 rounded bg-zinc-200/80 dark:bg-zinc-800 text-[#6C47FF] dark:text-violet-300 font-mono text-[12px]"
        >
          {part.slice(1, -1)}
        </code>
      );
    }
    return <React.Fragment key={idx}>{part}</React.Fragment>;
  });
}

export function SheetWorkspace({
  collection,
  sections,
  items,
  initialProgress,
  isAdmin,
}: SheetWorkspaceProps) {
  const isPackageSheet = collection.kind === "package_dsa";
  const isSqlSheet = collection.kind === "sql_sheet";
  const isYoutubeSeries =
    collection.kind === "youtube_series" ||
    collection.sub_category === "youtube_series";

  const [progress, setProgress] =
    useState<Record<string, UserItemProgress>>(initialProgress);
  const [filter, setFilter] = useState<
    "All" | "Easy" | "Medium" | "Hard" | "Bookmarked"
  >("All");
  const [packageFilter, setPackageFilter] = useState<string>("All");
  const [search, setSearch] = useState("");
  const [readMore, setReadMore] = useState(false);
  const [expandedItemIds, setExpandedItemIds] = useState<Record<string, boolean>>(() => {
    if (isYoutubeSeries && items.length > 0 && parseGameQuest(items[0].problem_statement).isGameQuest) {
      return { [items[0].id]: true };
    }
    return {};
  });
  const [openSections, setOpenSections] = useState<Record<string, boolean>>(() => {
    const init: Record<string, boolean> = {};
    const firstRootId = sections.find((s) => !s.parent_section_id)?.id;
    sections.forEach((s) => {
      init[s.id] = Boolean(s.parent_section_id) || (isYoutubeSeries && s.id === firstRootId);
    });
    return init;
  });
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [noteDrafts, setNoteDrafts] = useState<Record<string, string>>({});
  const [savingNoteId, setSavingNoteId] = useState<string | null>(null);
  const [lightboxUrl, setLightboxUrl] = useState<string | null>(null);
  const [flashcardItemId, setFlashcardItemId] = useState<string | null>(null);
  const [flashcardSide, setFlashcardSide] = useState<"solution" | "question">("solution");
  const [revealedHints, setRevealedHints] = useState<Record<string, boolean>>({});

  useEffect(() => {
    if (!flashcardItemId) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setFlashcardItemId(null);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [flashcardItemId]);

  const openSolutionFlashcard = (itemId: string) => {
    setFlashcardItemId(itemId);
    setFlashcardSide("solution");
  };

  const packageOptions = useMemo(() => {
    const tiers = new Set<string>();
    for (const it of items) {
      if (it.package_tier) tiers.add(it.package_tier);
    }
    return Array.from(tiers);
  }, [items]);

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
      if (isPackageSheet && packageFilter !== "All" && item.package_tier !== packageFilter)
        return false;

      if (q) {
        const match =
          item.title.toLowerCase().includes(q) ||
          item.episode_label.toLowerCase().includes(q) ||
          item.package_tier.toLowerCase().includes(q) ||
          item.tags.some((t) => t.toLowerCase().includes(q)) ||
          item.company_tags.some((c) => c.toLowerCase().includes(q));
        if (!match) return false;
      }
      return true;
    });
  }, [items, filter, packageFilter, isPackageSheet, search, progress]);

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
        patch.isCompleted ?? current.is_completed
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

  const toggleExpand = (id: string) =>
    setExpandedItemIds((prev) => ({ ...prev, [id]: !prev[id] }));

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

  const radius = 24;
  const circumference = 2 * Math.PI * radius;
  const strokeOffset = circumference - (counts.pct / 100) * circumference;

  const renderStatusCheckbox = (item: WorkspaceItem, isCompleted: boolean) => (
    <button
      type="button"
      onClick={() => syncProgress(item.id, { isCompleted: !isCompleted })}
      aria-label={`Mark ${item.title} completed`}
      className={cn(
        "w-5 h-5 rounded-md border-2 flex items-center justify-center shrink-0 transition-colors cursor-pointer",
        isCompleted
          ? "bg-emerald-500 border-emerald-500 text-white"
          : "border-zinc-300 dark:border-zinc-600 hover:border-zinc-400"
      )}
    >
      {isCompleted && <Check className="w-3.5 h-3.5 stroke-[3]" />}
    </button>
  );

  const renderBookmarkStar = (item: WorkspaceItem, isBookmarked: boolean) => (
    <button
      type="button"
      onClick={() => syncProgress(item.id, { isBookmarked: !isBookmarked })}
      aria-label={`Bookmark ${item.title}`}
      className="p-1.5 rounded-lg hover:bg-zinc-200/70 dark:hover:bg-zinc-800 transition-colors cursor-pointer"
    >
      <Star
        className={cn(
          "w-4 h-4",
          isBookmarked
            ? "fill-amber-400 text-amber-400"
            : "text-zinc-400 dark:text-zinc-500"
        )}
      />
    </button>
  );

  const renderSolutionDrawer = (item: WorkspaceItem) => {
    const p = progress[item.id];
    const noteValue =
      noteDrafts[item.id] !== undefined ? noteDrafts[item.id] : p?.personal_note ?? "";

    return (
      <div className="px-4 md:px-6 pb-5 pt-3 bg-zinc-50/80 dark:bg-[#0D0D10] border-t border-zinc-200/70 dark:border-zinc-800/60 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2 text-[11px] font-semibold uppercase tracking-wider text-zinc-500">
            <span>
              {isSqlSheet
                ? "ANSWER & SQL QUERY"
                : isYoutubeSeries
                  ? "MODULE NOTES & PRACTICE"
                  : "PROBLEM DETAILS & REVISION NOTE"}
            </span>
            <span
              className={cn(
                "px-2 py-0.5 rounded-full border normal-case",
                DIFF_PILL[item.difficulty]
              )}
            >
              {item.difficulty}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-3">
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
        </div>

        {(isSqlSheet || isYoutubeSeries) && item.problem_statement && (
          <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 p-4 text-sm text-zinc-700 dark:text-zinc-300 whitespace-pre-wrap leading-relaxed">
            {item.problem_statement}
          </div>
        )}

        {(isSqlSheet || isYoutubeSeries) && item.answer_markdown && (
          <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 p-4 text-xs md:text-sm text-zinc-800 dark:text-zinc-200 whitespace-pre-wrap leading-relaxed">
            {item.answer_markdown}
          </div>
        )}

        {isSqlSheet && item.code_snippet && (
          <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-950 text-zinc-100 overflow-hidden">
            <div className="flex items-center justify-between px-4 py-2 border-b border-zinc-800 text-xs text-zinc-400">
              <span className="font-mono uppercase">{item.code_language || "sql"}</span>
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
                    <span>Copy Query</span>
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
    );
  };

  /* 1. Package Wise DSA Row (matches Hynts 7-column layout) */
  const renderPackageRow = (item: WorkspaceItem, indexNum: number) => {
    const p = progress[item.id];
    const isCompleted = Boolean(p?.is_completed);
    const isBookmarked = Boolean(p?.is_bookmarked);
    const isExpanded = Boolean(expandedItemIds[item.id]);
    const topicTag = item.tags[0] || "DSA";

    return (
      <div
        key={item.id}
        className="border-b last:border-b-0 border-zinc-200 dark:border-zinc-800/80 transition-colors"
      >
        <div className="flex flex-col lg:grid lg:grid-cols-[44px_minmax(180px,1fr)_96px_84px_108px_84px_76px] xl:grid-cols-[52px_minmax(220px,1fr)_116px_104px_124px_96px_84px] lg:items-center gap-2 lg:gap-3 px-3.5 lg:px-4 py-3.5 hover:bg-zinc-100/60 dark:hover:bg-zinc-900/40">
          <div className="flex items-center gap-2.5 lg:justify-center">
            {renderStatusCheckbox(item, isCompleted)}
            <button
              type="button"
              onClick={() => toggleExpand(item.id)}
              className="lg:hidden text-left text-sm font-medium flex-1 min-w-0 truncate cursor-pointer"
            >
              {indexNum}. {item.title}
            </button>
            <div className="lg:hidden flex items-center gap-0.5 shrink-0">
              {renderBookmarkStar(item, isBookmarked)}
              <button
                type="button"
                onClick={() => toggleExpand(item.id)}
                aria-label="Toggle mobile solution"
                className="p-1 rounded-lg text-zinc-400 hover:text-black dark:hover:text-white shrink-0 cursor-pointer"
              >
                {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <button
            type="button"
            onClick={() => toggleExpand(item.id)}
            className="hidden lg:flex items-center gap-2.5 text-left min-w-0 cursor-pointer"
          >
            <span className="text-xs text-zinc-500 font-mono shrink-0">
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

          <div className="flex flex-wrap items-center gap-1.5 pl-8 lg:pl-0 lg:contents">
            <div className="flex items-center justify-center">
              <span className="px-2.5 py-0.5 rounded-md bg-zinc-100 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 text-[11px] text-zinc-600 dark:text-zinc-300 truncate max-w-[100px]">
                {topicTag}
              </span>
            </div>

            <div className="flex items-center justify-center gap-2">
              {item.practice_url ? (
                <a
                  href={item.practice_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  title={item.practice_platform || "Open Problem"}
                  className="w-7 h-7 rounded-full border border-zinc-200 dark:border-zinc-700 bg-zinc-100 dark:bg-zinc-900 flex items-center justify-center text-emerald-500 hover:border-emerald-500 transition-colors"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              ) : (
                !item.youtube_url && (
                  <span className="text-xs text-zinc-400">—</span>
                )
              )}

              {item.youtube_url && (
                <a
                  href={item.youtube_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  title="Watch video"
                  className="p-1 rounded-full bg-red-500/10 text-red-500 hover:bg-red-500/20"
                >
                  <YouTubeIcon className="w-4 h-4" />
                </a>
              )}
            </div>

            <div className="flex lg:justify-center items-center">
              <span className="px-2.5 lg:px-3 py-0.5 lg:py-1 rounded-full bg-violet-600/20 border border-violet-500/35 text-violet-600 dark:text-violet-300 text-[11px] font-semibold whitespace-nowrap">
                {item.package_tier || "3 - 5 LPA"}
              </span>
            </div>

            <div className="flex lg:justify-center items-center">
              <span
                className={cn(
                  "px-2.5 py-0.5 rounded-full border text-[11px] font-semibold",
                  DIFF_PILL[item.difficulty]
                )}
              >
                {item.difficulty}
              </span>
            </div>

            <div className="hidden lg:flex items-center justify-center gap-1">
              {renderBookmarkStar(item, isBookmarked)}
              <button
                type="button"
                onClick={() => toggleExpand(item.id)}
                aria-label="Toggle solution"
                className="p-1 rounded-lg text-zinc-400 hover:text-black dark:hover:text-white cursor-pointer"
              >
                {isExpanded ? (
                  <ChevronUp className="w-4 h-4" />
                ) : (
                  <ChevronDown className="w-4 h-4" />
                )}
              </button>
            </div>
          </div>
        </div>

        {isExpanded && renderSolutionDrawer(item)}
      </div>
    );
  };

  /* 2. SQL Sheet Flat Expandable Row (matches Hynts SQL Sheet layout) */
  const renderSqlRow = (item: WorkspaceItem, indexNum: number) => {
    const p = progress[item.id];
    const isCompleted = Boolean(p?.is_completed);
    const isBookmarked = Boolean(p?.is_bookmarked);
    const isExpanded = Boolean(expandedItemIds[item.id]);

    return (
      <div
        key={item.id}
        className="border-b last:border-b-0 border-zinc-200 dark:border-zinc-800/80 transition-colors"
      >
        <div className="grid grid-cols-[36px_1fr_34px_34px] sm:grid-cols-[52px_1fr_92px_96px_44px] items-center gap-2 sm:gap-3 px-3 sm:px-4 py-3.5 hover:bg-zinc-100/60 dark:hover:bg-zinc-900/40">
          <div className="flex items-center justify-center">
            {renderStatusCheckbox(item, isCompleted)}
          </div>

          <button
            type="button"
            onClick={() => toggleExpand(item.id)}
            className="flex items-center gap-3 text-left min-w-0 cursor-pointer"
          >
            <span className="text-xs text-zinc-500 font-mono shrink-0">
              {indexNum}.
            </span>
            <span
              className={cn(
                "text-sm font-medium truncate",
                isCompleted && "line-through text-zinc-400 dark:text-zinc-500"
              )}
            >
              {item.title}
            </span>
          </button>

          <div className="flex sm:justify-center items-center">
            {renderBookmarkStar(item, isBookmarked)}
          </div>

          <div className="hidden sm:flex justify-center items-center">
            <span
              className={cn(
                "px-2.5 py-0.5 rounded-full border text-[11px] font-semibold",
                DIFF_PILL[item.difficulty]
              )}
            >
              {item.difficulty}
            </span>
          </div>

          <div className="flex justify-end items-center">
            <button
              type="button"
              onClick={() => toggleExpand(item.id)}
              aria-label="Toggle SQL query answer"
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

        {isExpanded && renderSolutionDrawer(item)}
      </div>
    );
  };

  /* 3b. YouTube Series Quest / Lesson Row with Game I/O Drawer & Solution Flashcard */
  const renderYoutubeSeriesRow = (item: WorkspaceItem) => {
    const p = progress[item.id];
    const isCompleted = Boolean(p?.is_completed);
    const isBookmarked = Boolean(p?.is_bookmarked);
    const isExpanded = Boolean(expandedItemIds[item.id]);
    const quest = parseGameQuest(item.problem_statement);
    const hasSolutionCard = Boolean(item.code_snippet || item.answer_markdown);
    const hintOpen = Boolean(revealedHints[item.id]);
    const noteValue =
      noteDrafts[item.id] !== undefined ? noteDrafts[item.id] : p?.personal_note ?? "";

    return (
      <div
        key={item.id}
        className="border-t border-zinc-200 dark:border-zinc-800/80 transition-colors"
      >
        <div className="flex flex-wrap sm:grid sm:grid-cols-[40px_1fr_112px_56px_76px_76px_64px] items-center gap-2.5 sm:gap-3 px-4 sm:px-5 py-3.5 hover:bg-zinc-100/60 dark:hover:bg-zinc-900/40">
          <div className="flex items-center justify-center shrink-0">
            {renderStatusCheckbox(item, isCompleted)}
          </div>

          <button
            type="button"
            onClick={() => toggleExpand(item.id)}
            className="flex items-center gap-2.5 min-w-0 flex-1 text-left cursor-pointer"
          >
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

          <div className="flex items-center gap-2 ml-8 sm:ml-0 sm:contents">
            <div className="flex justify-center">
              {hasSolutionCard ? (
                <button
                  type="button"
                  onClick={() => openSolutionFlashcard(item.id)}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full border border-[#6C47FF]/40 bg-[#6C47FF]/10 text-[#6C47FF] hover:bg-[#6C47FF] hover:text-white text-[11px] font-semibold transition-colors cursor-pointer whitespace-nowrap"
                >
                  <Sparkles className="w-3 h-3" />
                  <span>Solution</span>
                </button>
              ) : item.practice_url ? (
                <a
                  href={item.practice_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  title={item.practice_platform || "Practice Problem"}
                  className="w-7 h-7 rounded-full border border-zinc-200 dark:border-zinc-800 bg-zinc-100 dark:bg-zinc-900 flex items-center justify-center text-zinc-700 dark:text-zinc-200 hover:border-zinc-400"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              ) : (
                <span className="text-xs text-zinc-500">—</span>
              )}
            </div>

            <div className="flex justify-center">
              {item.youtube_url ? (
                <a
                  href={item.youtube_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  title="Watch YouTube video"
                  className="p-1.5 rounded-lg bg-red-500/10 text-red-500 hover:bg-red-500/20 transition-colors"
                >
                  <YouTubeIcon className="w-4 h-4" />
                </a>
              ) : (
                <span className="text-xs text-zinc-500">—</span>
              )}
            </div>

            <div className="flex justify-center">
              {item.article_url ? (
                <a
                  href={item.article_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  title="Open Notes (Google Drive)"
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full border border-[#6C47FF]/40 bg-[#6C47FF]/10 text-[#6C47FF] hover:bg-[#6C47FF] hover:text-white text-[11px] font-semibold transition-colors"
                >
                  <FileText className="w-3 h-3" />
                  <span>Notes</span>
                </a>
              ) : (
                <span className="text-xs text-zinc-500">—</span>
              )}
            </div>

            <div className="flex justify-center">
              <span className={cn("text-xs font-medium", DIFF_TEXT[item.difficulty])}>
                {item.difficulty}
              </span>
            </div>

            <div className="flex items-center justify-center gap-0.5">
              {renderBookmarkStar(item, isBookmarked)}
              <button
                type="button"
                onClick={() => toggleExpand(item.id)}
                aria-label="Toggle quest details"
                className="p-1 rounded-lg text-zinc-400 hover:text-black dark:hover:text-white cursor-pointer"
              >
                {isExpanded ? (
                  <ChevronUp className="w-4 h-4" />
                ) : (
                  <ChevronDown className="w-4 h-4" />
                )}
              </button>
            </div>
          </div>
        </div>

        {isExpanded && (
          <div className="px-4 md:px-6 pb-5 pt-4 bg-zinc-50/90 dark:bg-[#0D0D11] border-t border-zinc-200/70 dark:border-zinc-800/70 space-y-4">
            {quest.isGameQuest ? (
              <>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    {quest.zone && (
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#FF6000]/12 border border-[#FF6000]/30 text-[#FF6000] text-[11px] font-semibold">
                        <Gamepad2 className="w-3.5 h-3.5" />
                        <span>{quest.zone}</span>
                      </span>
                    )}
                    {item.tags.slice(0, 3).map((tag) => (
                      <span
                        key={tag}
                        className="px-2 py-0.5 rounded-md bg-zinc-200/70 dark:bg-zinc-800/90 text-zinc-700 dark:text-zinc-300 text-[11px] font-medium"
                      >
                        {tag}
                      </span>
                    ))}
                  </div>

                  {hasSolutionCard && (
                    <button
                      type="button"
                      onClick={() => openSolutionFlashcard(item.id)}
                      className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#6C47FF] hover:bg-[#5B35F5] text-white text-xs font-semibold shadow-xs transition-colors cursor-pointer"
                    >
                      <Layers className="w-3.5 h-3.5" />
                      <span>See Solution Flashcard</span>
                    </button>
                  )}
                </div>

                <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#141418] p-4 space-y-3">
                  {quest.story && (
                    <div className="space-y-1">
                      <p className="text-[11px] font-bold uppercase tracking-wider text-zinc-400">
                        Quest Story
                      </p>
                      <p className="text-sm text-zinc-700 dark:text-zinc-200 leading-relaxed">
                        {quest.story}
                      </p>
                    </div>
                  )}

                  {quest.mission && (
                    <div className="space-y-1 pt-2 border-t border-zinc-100 dark:border-zinc-800/80">
                      <p className="text-[11px] font-bold uppercase tracking-wider text-[#6C47FF]">
                        Your Mission
                      </p>
                      <p className="text-sm font-medium text-zinc-900 dark:text-white leading-relaxed">
                        {quest.mission}
                      </p>
                    </div>
                  )}

                  {quest.rules && (
                    <div className="space-y-1 pt-2 border-t border-zinc-100 dark:border-zinc-800/80">
                      <p className="text-[11px] font-bold uppercase tracking-wider text-zinc-400">
                        Game Rules
                      </p>
                      <p className="text-xs sm:text-sm text-zinc-600 dark:text-zinc-300 whitespace-pre-line leading-relaxed">
                        {quest.rules}
                      </p>
                    </div>
                  )}

                  {quest.hint && (
                    <div className="pt-2 border-t border-zinc-100 dark:border-zinc-800/80">
                      <button
                        type="button"
                        onClick={() =>
                          setRevealedHints((prev) => ({
                            ...prev,
                            [item.id]: !prev[item.id],
                          }))
                        }
                        className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-600 dark:text-amber-400 hover:underline cursor-pointer"
                      >
                        <Lightbulb className="w-3.5 h-3.5" />
                        <span>{hintOpen ? "Hide Beginner Hint" : "Need a Beginner Hint?"}</span>
                      </button>
                      {hintOpen && (
                        <div className="mt-2 rounded-lg border border-amber-500/30 bg-amber-500/10 px-3.5 py-2.5 text-xs text-amber-900 dark:text-amber-200 leading-relaxed">
                          {renderInlineCodeText(quest.hint)}
                        </div>
                      )}
                    </div>
                  )}
                </div>

                {/* Left Side Input / Right Side Output */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                  <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#121216] overflow-hidden">
                    <div className="px-3.5 py-2 border-b border-zinc-200 dark:border-zinc-800/80 bg-zinc-100/70 dark:bg-[#18181E] flex items-center justify-between">
                      <span className="text-[11px] font-bold uppercase tracking-wider text-sky-600 dark:text-sky-400">
                        Input (Given Values)
                      </span>
                      <span className="text-[10px] font-mono text-zinc-400">LEFT</span>
                    </div>
                    <pre className="p-3.5 font-mono text-xs sm:text-[13px] text-zinc-800 dark:text-zinc-200 whitespace-pre-wrap leading-relaxed">
                      {quest.input || "—"}
                    </pre>
                  </div>

                  <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-950 text-zinc-100 overflow-hidden">
                    <div className="px-3.5 py-2 border-b border-zinc-800 bg-zinc-900/90 flex items-center justify-between">
                      <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-emerald-400">
                        <Terminal className="w-3.5 h-3.5" />
                        <span>Output (Expected Result)</span>
                      </span>
                      <span className="text-[10px] font-mono text-zinc-500">RIGHT</span>
                    </div>
                    <pre className="p-3.5 font-mono text-xs sm:text-[13px] text-emerald-300 whitespace-pre-wrap leading-relaxed">
                      {quest.output || "—"}
                    </pre>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                  <div className="flex flex-wrap items-center gap-2">
                    {hasSolutionCard && (
                      <button
                        type="button"
                        onClick={() => openSolutionFlashcard(item.id)}
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-gradient-to-r from-[#6C47FF] to-[#FF6000] text-white text-xs font-semibold hover:opacity-95 transition-opacity cursor-pointer"
                      >
                        <Sparkles className="w-3.5 h-3.5" />
                        <span>Flip Open Solution Card</span>
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => syncProgress(item.id, { isCompleted: !isCompleted })}
                      className={cn(
                        "inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border text-xs font-semibold transition-colors cursor-pointer",
                        isCompleted
                          ? "border-emerald-500/40 bg-emerald-500/15 text-emerald-500"
                          : "border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 text-zinc-700 dark:text-zinc-200 hover:border-emerald-500/50"
                      )}
                    >
                      <Check className="w-3.5 h-3.5" />
                      <span>{isCompleted ? "Quest Completed" : "Mark Completed"}</span>
                    </button>
                  </div>
                </div>

                <div className="pt-2 border-t border-zinc-200 dark:border-zinc-800/70">
                  <label className="block text-[11px] font-semibold uppercase tracking-wider text-zinc-500 mb-1.5">
                    My Revision Note
                  </label>
                  <div className="flex flex-col sm:flex-row gap-2">
                    <textarea
                      rows={1}
                      value={noteValue}
                      onChange={(e) =>
                        setNoteDrafts((prev) => ({ ...prev, [item.id]: e.target.value }))
                      }
                      placeholder="Write what you learned from this quest..."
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
              </>
            ) : (
              renderSolutionDrawer(item)
            )}
          </div>
        )}
      </div>
    );
  };

  /* 3. Standard DSA Sheet / 20 Patterns Row (matches Strivers / 20 Patterns row UI) */
  const renderAccordionItemRow = (item: WorkspaceItem) => {
    const p = progress[item.id];
    const isCompleted = Boolean(p?.is_completed);
    const isBookmarked = Boolean(p?.is_bookmarked);
    const isExpanded = Boolean(expandedItemIds[item.id]);

    return (
      <div
        key={item.id}
        className="border-t border-zinc-200 dark:border-zinc-800/80 transition-colors"
      >
        <div className="flex flex-wrap sm:flex-nowrap items-center justify-between gap-3 px-5 py-3.5 hover:bg-zinc-100/60 dark:hover:bg-zinc-900/40">
          <div className="flex items-center gap-3.5 min-w-0 flex-1">
            {renderStatusCheckbox(item, isCompleted)}

            <button
              type="button"
              onClick={() => toggleExpand(item.id)}
              className="flex items-center gap-2.5 text-left min-w-0 flex-1 cursor-pointer"
            >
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

          <div className="flex items-center gap-3.5 shrink-0 ml-8 sm:ml-0">
            {item.practice_url && (
              <a
                href={item.practice_url}
                target="_blank"
                rel="noopener noreferrer"
                title={item.practice_platform || "Practice Problem"}
                className="w-7 h-7 rounded-full border border-zinc-200 dark:border-zinc-800 bg-zinc-100 dark:bg-zinc-900 flex items-center justify-center text-zinc-700 dark:text-zinc-200 hover:border-zinc-400"
              >
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            )}

            <span className={cn("text-xs font-medium min-w-[54px]", DIFF_TEXT[item.difficulty])}>
              {item.difficulty}
            </span>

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

            {renderBookmarkStar(item, isBookmarked)}

            <button
              type="button"
              onClick={() => toggleExpand(item.id)}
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

        {isExpanded && renderSolutionDrawer(item)}
      </div>
    );
  };

  const rootSections = sections.filter((s) => !s.parent_section_id);
  const unsectionedItems = filteredItems.filter((i) => !i.section_id);

  const donutCard = (
    <div className="w-fit min-w-[215px] rounded-2xl border border-zinc-200 dark:border-zinc-800/90 bg-white dark:bg-[#141418] px-4 py-3.5 flex items-center gap-4 shadow-xs shrink-0">
      <div className="relative w-12 h-12 shrink-0 flex items-center justify-center">
        <svg className="w-12 h-12 -rotate-90" viewBox="0 0 60 60">
          <circle
            cx="30"
            cy="30"
            r={radius}
            strokeWidth="5.5"
            fill="none"
            className="stroke-zinc-200 dark:stroke-zinc-800"
          />
          <circle
            cx="30"
            cy="30"
            r={radius}
            strokeWidth="5.5"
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
          {counts.completed}/{counts.total}
        </p>
      </div>
    </div>
  );

  const standardFilterPills = (
    <div className="inline-flex flex-wrap items-center gap-1 rounded-full border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#141418] p-1">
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
              "inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium transition-all cursor-pointer",
              active
                ? "border border-black dark:border-white bg-zinc-100 dark:bg-zinc-900 text-black dark:text-white font-semibold"
                : "text-zinc-500 hover:text-black dark:hover:text-white"
            )}
          >
            <span>{label}</span>
            <span className="px-1.5 py-0.5 rounded-full bg-zinc-200/80 dark:bg-zinc-800 text-[10px]">
              {cnt}
            </span>
          </button>
        );
      })}
    </div>
  );

  const packageFilterPills = (
    <div className="inline-flex flex-wrap items-center gap-1.5 rounded-full border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111113] p-1.5">
      <button
        type="button"
        onClick={() => {
          setFilter("All");
          setPackageFilter("All");
        }}
        className={cn(
          "px-4 py-1.5 rounded-full text-xs font-medium transition-all cursor-pointer",
          filter === "All" && packageFilter === "All"
            ? "border border-black dark:border-white bg-zinc-100 dark:bg-zinc-900 text-black dark:text-white font-semibold"
            : "text-zinc-500 hover:text-black dark:hover:text-white"
        )}
      >
        All
      </button>

      <select
        aria-label="Filter by Difficulty"
        value={filter === "Bookmarked" ? "All" : filter}
        onChange={(e) => setFilter(e.target.value as typeof filter)}
        className="px-3 py-1.5 rounded-full bg-transparent text-xs font-medium text-zinc-700 dark:text-zinc-300 focus:outline-none cursor-pointer"
      >
        <option value="All" className="bg-white dark:bg-zinc-950">
          Difficulty
        </option>
        <option value="Easy" className="bg-white dark:bg-zinc-950">
          Easy
        </option>
        <option value="Medium" className="bg-white dark:bg-zinc-950">
          Medium
        </option>
        <option value="Hard" className="bg-white dark:bg-zinc-950">
          Hard
        </option>
      </select>

      <select
        aria-label="Filter by Package Tier"
        value={packageFilter}
        onChange={(e) => setPackageFilter(e.target.value)}
        className="px-3 py-1.5 rounded-full bg-transparent text-xs font-medium text-zinc-700 dark:text-zinc-300 focus:outline-none cursor-pointer"
      >
        <option value="All" className="bg-white dark:bg-zinc-950">
          Package
        </option>
        {packageOptions.map((tier) => (
          <option key={tier} value={tier} className="bg-white dark:bg-zinc-950">
            {tier}
          </option>
        ))}
      </select>

      <span className="h-4 w-px bg-zinc-200 dark:bg-zinc-800" />

      <button
        type="button"
        onClick={() =>
          setFilter((prev) => (prev === "Bookmarked" ? "All" : "Bookmarked"))
        }
        className={cn(
          "inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-medium transition-all cursor-pointer",
          filter === "Bookmarked"
            ? "border border-amber-500/60 bg-amber-500/10 text-amber-500 font-semibold"
            : "text-zinc-500 hover:text-black dark:hover:text-white"
        )}
      >
        <Star className="w-3.5 h-3.5" />
        <span>Bookmarked</span>
      </button>
    </div>
  );

  const isSearchOrFiltered = filter !== "All" || search.trim().length > 0;

  return (
    <div className="space-y-5">
      {/* Header matching Hynts proportions */}
      <div className="space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">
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
          <div className="text-sm sm:text-[15px] text-zinc-600 dark:text-zinc-400 max-w-4xl leading-relaxed">
            <p className={cn(!readMore && "line-clamp-2")}>{collection.description}</p>
            {collection.description.length > 110 && (
              <button
                type="button"
                onClick={() => setReadMore((r) => !r)}
                className="text-xs text-blue-500 dark:text-blue-400 font-medium mt-1.5 cursor-pointer"
              >
                {readMore ? "Show Less" : "Read More"}
              </button>
            )}
          </div>
        )}

        <div className="flex flex-wrap items-center gap-2 text-xs sm:text-[13px] text-zinc-500 dark:text-zinc-400">
          {isPackageSheet ? (
            <>
              <span className="font-medium text-zinc-700 dark:text-zinc-300">
                {counts.total} Problems
              </span>
              <span>·</span>
              <span>
                {packageOptions.length || 6} Package Tiers (3 LPA - 40+ LPA)
              </span>
            </>
          ) : (
            <>
              <span>By {collection.badge_text || "CodeWithSpecter"}</span>
              <span>·</span>
              <span>{counts.total} Problems</span>
            </>
          )}
        </div>
      </div>

      {/* Compact Donut + Single-Row Right Filter & Search Bar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        {donutCard}

        <div className="flex flex-col sm:flex-row sm:items-center gap-2.5 flex-wrap lg:flex-nowrap">
          {isPackageSheet ? packageFilterPills : standardFilterPills}

          <div className="relative w-full sm:w-48 lg:w-52 shrink-0">
            <Search className="w-3.5 h-3.5 text-zinc-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={isSqlSheet ? "Search SQL queries..." : "Search problems..."}
              className="w-full pl-9 pr-4 py-1.5 rounded-full border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#141418] text-xs focus:outline-none focus:border-[#6C47FF]"
            />
          </div>
        </div>
      </div>

      {/* Sheet Body per Selected Mode */}
      {items.length === 0 && sections.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-zinc-300 dark:border-zinc-800 p-10 text-center space-y-2">
          <p className="text-sm font-semibold">No items published in this sheet yet</p>
          <p className="text-xs text-zinc-500">
            Problems, code implementations, and video links uploaded from Admin CMS appear
            here immediately.
          </p>
        </div>
      ) : isPackageSheet ? (
        <div className="rounded-xl border border-zinc-200 dark:border-zinc-800/90 bg-white dark:bg-[#0E0E11] overflow-hidden">
          <div className="hidden lg:grid lg:grid-cols-[44px_minmax(180px,1fr)_96px_84px_108px_84px_76px] xl:grid-cols-[52px_minmax(220px,1fr)_116px_104px_124px_96px_84px] items-center gap-3 px-4 py-3 text-[11px] font-semibold uppercase tracking-wider text-zinc-500 border-b border-zinc-200 dark:border-zinc-800/80">
            <span className="text-center">STATUS</span>
            <span>PROBLEM</span>
            <span className="text-center">TOPIC</span>
            <span className="text-center">PRACTICE</span>
            <span className="text-center">PACKAGE</span>
            <span className="text-center">DIFFICULTY</span>
            <span className="text-center">SAVE</span>
          </div>
          {filteredItems.length === 0 ? (
            <div className="p-8 text-center text-xs text-zinc-500">
              No matching problems for the selected filter.
            </div>
          ) : (
            filteredItems.map((item, idx) => renderPackageRow(item, idx + 1))
          )}
        </div>
      ) : isSqlSheet ? (
        <div className="rounded-xl border border-zinc-200 dark:border-zinc-800/90 bg-white dark:bg-[#0E0E11] overflow-hidden">
          <div className="hidden sm:grid grid-cols-[52px_1fr_92px_96px_44px] items-center gap-3 px-4 py-3 text-[11px] font-semibold uppercase tracking-wider text-zinc-500 border-b border-zinc-200 dark:border-zinc-800/80">
            <span className="text-center">STATUS</span>
            <span>PROBLEM</span>
            <span className="text-center">REVISION</span>
            <span className="text-center">LEVEL</span>
            <span />
          </div>
          {filteredItems.length === 0 ? (
            <div className="p-8 text-center text-xs text-zinc-500">
              No matching SQL queries for the selected filter.
            </div>
          ) : (
            filteredItems.map((item, idx) => renderSqlRow(item, idx + 1))
          )}
        </div>
      ) : (
        <div className="space-y-2.5">
          {rootSections.map((section) => {
            const childSections = sections.filter(
              (s) => s.parent_section_id === section.id
            );
            const directItems = filteredItems.filter((i) => i.section_id === section.id);
            const childIds = new Set(childSections.map((c) => c.id));
            const sectionAllItems = filteredItems.filter(
              (i) => i.section_id === section.id || (i.section_id && childIds.has(i.section_id))
            );
            if (isSearchOrFiltered && sectionAllItems.length === 0) return null;

            const doneCount = sectionAllItems.filter(
              (i) => progress[i.id]?.is_completed
            ).length;
            const secPct =
              sectionAllItems.length > 0
                ? Math.round((doneCount / sectionAllItems.length) * 100)
                : 0;
            const isOpen = isSearchOrFiltered
              ? true
              : Boolean(openSections[section.id]);

            return (
              <div
                key={section.id}
                className="rounded-xl border border-zinc-200 dark:border-zinc-800/85 bg-white dark:bg-[#141418] overflow-hidden"
              >
                <button
                  type="button"
                  onClick={() =>
                    setOpenSections((prev) => ({
                      ...prev,
                      [section.id]: !prev[section.id],
                    }))
                  }
                  className="w-full px-5 py-3.5 flex items-center justify-between gap-4 hover:bg-zinc-50 dark:hover:bg-zinc-900/40 transition-colors cursor-pointer"
                >
                  <div className="text-left min-w-0">
                    <h2 className="text-sm md:text-[15px] font-semibold truncate">
                      {section.title}
                    </h2>
                  </div>

                  <div className="flex items-center gap-4 shrink-0">
                    <span className="text-xs text-zinc-400 font-mono">
                      {doneCount}/{sectionAllItems.length}
                    </span>
                    <div className="hidden sm:block w-24 md:w-32 h-2 rounded-full bg-zinc-200 dark:bg-[#23232A] overflow-hidden">
                      <div
                        className="h-full bg-[#FF6000] transition-all"
                        style={{ width: `${secPct}%` }}
                      />
                    </div>
                    {isOpen ? (
                      <ChevronUp className="w-4 h-4 text-zinc-400" />
                    ) : (
                      <ChevronDown className="w-4 h-4 text-zinc-400" />
                    )}
                  </div>
                </button>

                {isOpen && (
                  <div>
                    {isYoutubeSeries && (directItems.length > 0 || childSections.length > 0) && (
                      <div className="hidden sm:grid grid-cols-[40px_1fr_112px_56px_76px_76px_64px] items-center gap-3 px-5 py-2.5 text-[11px] font-semibold uppercase tracking-wider text-zinc-500 border-t border-zinc-200 dark:border-zinc-800/80 bg-zinc-50/70 dark:bg-[#111115]">
                        <span className="text-center">DONE</span>
                        <span>TITLE</span>
                        <span className="text-center">SOLUTION</span>
                        <span className="text-center">VIDEO</span>
                        <span className="text-center">NOTES</span>
                        <span className="text-center">LEVEL</span>
                        <span className="text-center">SAVE</span>
                      </div>
                    )}

                    {directItems.map((item) =>
                      isYoutubeSeries
                        ? renderYoutubeSeriesRow(item)
                        : renderAccordionItemRow(item)
                    )}

                    {childSections.map((sub) => {
                      const subItems = filteredItems.filter(
                        (i) => i.section_id === sub.id
                      );
                      const subDone = subItems.filter(
                        (i) => progress[i.id]?.is_completed
                      ).length;
                      const subOpen = Boolean(openSections[sub.id]);

                      return (
                        <div
                          key={sub.id}
                          className="border-t border-zinc-200 dark:border-zinc-800/80"
                        >
                          <button
                            type="button"
                            onClick={() =>
                              setOpenSections((prev) => ({
                                ...prev,
                                [sub.id]: !prev[sub.id],
                              }))
                            }
                            className="w-full px-5 py-3 bg-zinc-100/70 dark:bg-[#16161B] flex items-center justify-between gap-3 text-xs md:text-sm font-semibold text-zinc-700 dark:text-zinc-200 cursor-pointer"
                          >
                            <span className="truncate">{sub.title}</span>
                            <span className="flex items-center gap-3 text-xs text-zinc-500 font-mono shrink-0">
                              <span>
                                {subDone}/{subItems.length}
                              </span>
                              {subOpen ? (
                                <ChevronUp className="w-3.5 h-3.5" />
                              ) : (
                                <ChevronDown className="w-3.5 h-3.5" />
                              )}
                            </span>
                          </button>
                          {subOpen &&
                            subItems.map((item) =>
                              isYoutubeSeries
                                ? renderYoutubeSeriesRow(item)
                                : renderAccordionItemRow(item)
                            )}
                        </div>
                      );
                    })}

                    {directItems.length === 0 && childSections.length === 0 && (
                      <div className="px-5 py-4 border-t border-zinc-200 dark:border-zinc-800/80 text-xs text-zinc-500">
                        No problems added to this section yet — add via Admin CMS (`/admin`).
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}

          {unsectionedItems.length > 0 && (
            <div className="rounded-xl border border-zinc-200 dark:border-zinc-800/90 bg-white dark:bg-[#111113] overflow-hidden">
              {isYoutubeSeries && (
                <div className="hidden sm:grid grid-cols-[40px_1fr_112px_56px_76px_76px_64px] items-center gap-3 px-5 py-2.5 text-[11px] font-semibold uppercase tracking-wider text-zinc-500 border-b border-zinc-200 dark:border-zinc-800/80 bg-zinc-50/70 dark:bg-[#111115]">
                  <span className="text-center">DONE</span>
                  <span>TITLE</span>
                  <span className="text-center">SOLUTION</span>
                  <span className="text-center">VIDEO</span>
                  <span className="text-center">NOTES</span>
                  <span className="text-center">LEVEL</span>
                  <span className="text-center">SAVE</span>
                </div>
              )}
              {unsectionedItems.map((item) =>
                isYoutubeSeries
                  ? renderYoutubeSeriesRow(item)
                  : renderAccordionItemRow(item)
              )}
            </div>
          )}
        </div>
      )}

      {/* Interactive Solution Flashcard Popup */}
      {(() => {
        if (!flashcardItemId) return null;
        const cardIndex = filteredItems.findIndex((i) => i.id === flashcardItemId);
        const cardItem =
          cardIndex >= 0
            ? filteredItems[cardIndex]
            : items.find((i) => i.id === flashcardItemId) ?? null;
        if (!cardItem) return null;

        const cardQuest = parseGameQuest(cardItem.problem_statement);
        const cardCompleted = Boolean(progress[cardItem.id]?.is_completed);
        const prevItem = cardIndex > 0 ? filteredItems[cardIndex - 1] : null;
        const nextItem =
          cardIndex >= 0 && cardIndex < filteredItems.length - 1
            ? filteredItems[cardIndex + 1]
            : null;

        return (
          <div
            role="dialog"
            aria-modal="true"
            onClick={() => setFlashcardItemId(null)}
            className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-3 sm:p-5"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-2xl max-h-[90vh] flex flex-col rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111116] shadow-2xl overflow-hidden"
            >
              {/* Flashcard Top Header */}
              <div className="px-5 py-4 border-b border-zinc-200 dark:border-zinc-800/90 bg-zinc-50 dark:bg-[#16161D] flex items-start justify-between gap-3">
                <div className="space-y-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#6C47FF]/15 text-[#6C47FF] text-[11px] font-bold">
                      <Layers className="w-3 h-3" />
                      <span>
                        {flashcardSide === "solution" ? "SOLUTION FLASHCARD" : "QUEST CARD"}
                      </span>
                    </span>
                    {cardItem.episode_label && (
                      <span className="text-xs font-mono text-zinc-500">
                        {cardItem.episode_label}
                        {cardIndex >= 0 ? ` · ${cardIndex + 1}/${filteredItems.length}` : ""}
                      </span>
                    )}
                    <span
                      className={cn(
                        "px-2 py-0.5 rounded-full border text-[10px] font-semibold",
                        DIFF_PILL[cardItem.difficulty]
                      )}
                    >
                      {cardItem.difficulty}
                    </span>
                  </div>
                  <h3 className="text-base sm:text-lg font-bold tracking-tight truncate">
                    {cardItem.title}
                  </h3>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() =>
                      setFlashcardSide((s) => (s === "solution" ? "question" : "solution"))
                    }
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-xs font-semibold hover:border-[#6C47FF] transition-colors cursor-pointer"
                  >
                    <RotateCw className="w-3.5 h-3.5 text-[#6C47FF]" />
                    <span>
                      {flashcardSide === "solution" ? "Flip to Quest" : "Flip to Solution"}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setFlashcardItemId(null)}
                    aria-label="Close flashcard"
                    className="p-1.5 rounded-full border border-zinc-200 dark:border-zinc-800 hover:bg-zinc-200/70 dark:hover:bg-zinc-800 cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* Flashcard Body */}
              <div className="flex-1 overflow-y-auto p-5 space-y-4">
                {flashcardSide === "solution" ? (
                  <>
                    {cardItem.answer_markdown && (
                      <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50/80 dark:bg-[#17171F] p-4 space-y-2">
                        <p className="text-[11px] font-bold uppercase tracking-wider text-[#FF6000]">
                          How the Logic Works
                        </p>
                        <div className="text-xs sm:text-sm text-zinc-800 dark:text-zinc-200 whitespace-pre-line leading-relaxed space-y-1">
                          {cardItem.answer_markdown.split("\n").map((line, i) => (
                            <p key={i}>{renderInlineCodeText(line)}</p>
                          ))}
                        </div>
                      </div>
                    )}

                    {cardItem.code_snippet && (
                      <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-950 text-zinc-100 overflow-hidden">
                        <div className="flex items-center justify-between px-4 py-2 border-b border-zinc-800 text-xs text-zinc-400">
                          <span className="font-mono">
                            Main.java ({cardItem.code_language || "java"})
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              handleCopyCode(`fc-${cardItem.id}`, cardItem.code_snippet)
                            }
                            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md hover:bg-zinc-800 text-zinc-300 transition-colors cursor-pointer"
                          >
                            {copiedId === `fc-${cardItem.id}` ? (
                              <>
                                <Check className="w-3.5 h-3.5 text-emerald-400" />
                                <span className="text-emerald-400">Copied</span>
                              </>
                            ) : (
                              <>
                                <Copy className="w-3.5 h-3.5" />
                                <span>Copy Java Code</span>
                              </>
                            )}
                          </button>
                        </div>
                        <pre className="p-4 overflow-x-auto font-mono text-xs sm:text-[13px] leading-relaxed">
                          <code>{cardItem.code_snippet}</code>
                        </pre>
                      </div>
                    )}

                    {cardQuest.isGameQuest && (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-[#15151B] p-3">
                          <p className="text-[10px] font-bold uppercase tracking-wider text-sky-600 dark:text-sky-400 mb-1">
                            Input
                          </p>
                          <pre className="font-mono text-xs text-zinc-700 dark:text-zinc-300 whitespace-pre-wrap">
                            {cardQuest.input}
                          </pre>
                        </div>
                        <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-950 p-3">
                          <p className="text-[10px] font-bold uppercase tracking-wider text-emerald-400 mb-1">
                            Output
                          </p>
                          <pre className="font-mono text-xs text-emerald-300 whitespace-pre-wrap">
                            {cardQuest.output}
                          </pre>
                        </div>
                      </div>
                    )}
                  </>
                ) : (
                  <div className="space-y-4">
                    {cardQuest.isGameQuest ? (
                      <>
                        {cardQuest.zone && (
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#FF6000]/12 border border-[#FF6000]/30 text-[#FF6000] text-[11px] font-semibold">
                            <Gamepad2 className="w-3.5 h-3.5" />
                            <span>{cardQuest.zone}</span>
                          </span>
                        )}
                        <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-[#17171F] p-4 space-y-2.5">
                          <p className="text-sm text-zinc-700 dark:text-zinc-200 leading-relaxed">
                            {cardQuest.story}
                          </p>
                          <p className="text-sm font-semibold text-zinc-900 dark:text-white leading-relaxed">
                            Mission: {cardQuest.mission}
                          </p>
                          {cardQuest.hint && (
                            <p className="text-xs text-amber-600 dark:text-amber-300 pt-1">
                              Hint: {renderInlineCodeText(cardQuest.hint)}
                            </p>
                          )}
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-[#15151B] p-3">
                            <p className="text-[10px] font-bold uppercase tracking-wider text-sky-600 dark:text-sky-400 mb-1">
                              Input
                            </p>
                            <pre className="font-mono text-xs text-zinc-700 dark:text-zinc-300 whitespace-pre-wrap">
                              {cardQuest.input}
                            </pre>
                          </div>
                          <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-950 p-3">
                            <p className="text-[10px] font-bold uppercase tracking-wider text-emerald-400 mb-1">
                              Expected Output
                            </p>
                            <pre className="font-mono text-xs text-emerald-300 whitespace-pre-wrap">
                              {cardQuest.output}
                            </pre>
                          </div>
                        </div>
                      </>
                    ) : (
                      <div className="text-sm text-zinc-700 dark:text-zinc-300 whitespace-pre-wrap">
                        {cardItem.problem_statement || "Practice this lesson in your compiler."}
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* Flashcard Footer Controls */}
              <div className="px-5 py-3.5 border-t border-zinc-200 dark:border-zinc-800/90 bg-zinc-50 dark:bg-[#16161D] flex flex-wrap items-center justify-between gap-2">
                <button
                  type="button"
                  disabled={!prevItem}
                  onClick={() => {
                    if (prevItem) {
                      setFlashcardItemId(prevItem.id);
                      setFlashcardSide("solution");
                    }
                  }}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 text-xs font-semibold disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
                >
                  <ChevronLeft className="w-3.5 h-3.5" />
                  <span>Prev</span>
                </button>

                <button
                  type="button"
                  onClick={() =>
                    syncProgress(cardItem.id, { isCompleted: !cardCompleted })
                  }
                  className={cn(
                    "inline-flex items-center gap-1.5 px-4 py-1.5 rounded-xl text-xs font-semibold transition-colors cursor-pointer",
                    cardCompleted
                      ? "bg-emerald-500 text-white"
                      : "bg-black dark:bg-white text-white dark:text-black hover:opacity-90"
                  )}
                >
                  <Check className="w-3.5 h-3.5" />
                  <span>{cardCompleted ? "Solved!" : "Mark as Solved"}</span>
                </button>

                <button
                  type="button"
                  disabled={!nextItem}
                  onClick={() => {
                    if (nextItem) {
                      setFlashcardItemId(nextItem.id);
                      setFlashcardSide("solution");
                    }
                  }}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 text-xs font-semibold disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
                >
                  <span>Next</span>
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>
        );
      })()}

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
