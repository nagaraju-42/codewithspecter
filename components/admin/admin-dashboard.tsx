"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  Plus,
  Trash2,
  Upload,
  CheckCircle2,
  AlertCircle,
  ArrowLeft,
  FolderKanban,
  Code2,
  LayoutTemplate,
  FileJson,
  Pencil,
  ExternalLink,
  Search,
  Eye,
  EyeOff,
  X,
} from "lucide-react";
import type {
  Collection,
  CollectionKind,
  CollectionSection,
  Difficulty,
  HomeShowcaseItem,
  SiteSettings,
  WorkspaceItem,
} from "@/types/database";
import { cn } from "@/lib/utils";

interface AdminDashboardProps {
  adminEmail: string;
  initialCollectionId?: string;
  initialSettings: SiteSettings;
  initialShowcase: HomeShowcaseItem[];
  initialCollections: Collection[];
  initialSections: CollectionSection[];
  initialItems: WorkspaceItem[];
}

const COLLECTION_KINDS: { value: CollectionKind; label: string; routePrefix: string }[] = [
  { value: "youtube_series", label: "YouTube Series (Modules + Notes + Compiler)", routePrefix: "/preparation/youtube-series" },
  { value: "dsa_sheet", label: "DSA Sheet (Roadmap)", routePrefix: "/preparation/dsa-sheets" },
  { value: "dsa_pattern", label: "20 DSA Patterns", routePrefix: "/preparation/20-essential-dsa-patterns" },
  { value: "package_dsa", label: "Package Wise DSA", routePrefix: "/preparation/package-wise-dsa-sheet" },
  { value: "sql_sheet", label: "SQL Sheet", routePrefix: "/preparation/sql-sheet" },
];

function isYoutubeSeriesCol(col: Pick<Collection, "kind" | "sub_category">): boolean {
  return col.kind === "youtube_series" || col.sub_category === "youtube_series";
}

function getCollectionHref(col: Collection): string {
  if (isYoutubeSeriesCol(col)) return `/preparation/youtube-series/${col.slug}`;
  if (col.kind === "dsa_sheet") return `/preparation/dsa-sheets/${col.slug}`;
  if (col.kind === "dsa_pattern") return "/preparation/20-essential-dsa-patterns";
  if (col.kind === "package_dsa") return "/preparation/package-wise-dsa-sheet";
  return "/preparation/sql-sheet";
}

type TabKey = "items" | "collections" | "home";

export function AdminDashboard(props: AdminDashboardProps) {
  const [tab, setTab] = useState<TabKey>("items");
  const [toast, setToast] = useState<{ type: "ok" | "err"; msg: string } | null>(null);
  const [busy, setBusy] = useState(false);

  const [collections, setCollections] = useState(props.initialCollections);
  const [sections, setSections] = useState(props.initialSections);
  const [items, setItems] = useState(props.initialItems);
  const [settings, setSettings] = useState(props.initialSettings);
  const [showcase, setShowcase] = useState(props.initialShowcase);

  const defaultColId =
    (props.initialCollectionId &&
      props.initialCollections.some((c) => c.id === props.initialCollectionId) &&
      props.initialCollectionId) ||
    props.initialCollections[0]?.id ||
    "";

  const notify = (type: "ok" | "err", msg: string) => {
    setToast({ type, msg });
    window.setTimeout(() => setToast(null), 4000);
  };

  async function mutateCms(
    table: string,
    action: "upsert" | "insert_many" | "delete",
    body: { payload?: Record<string, unknown>; rows?: Record<string, unknown>[]; id?: string }
  ) {
    setBusy(true);
    try {
      const res = await fetch("/api/admin/cms", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ table, action, ...body }),
      });
      const json = await res.json();
      if (!res.ok) {
        notify("err", json.error || "Save failed");
        return null;
      }
      notify("ok", "Saved to Supabase");
      return json;
    } catch (err) {
      notify("err", err instanceof Error ? err.message : "Network error");
      return null;
    } finally {
      setBusy(false);
    }
  }

  async function uploadAsset(file: File, folder: string): Promise<string | null> {
    setBusy(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      fd.append("folder", folder);
      const res = await fetch("/api/admin/upload", { method: "POST", body: fd });
      const json = await res.json();
      if (!res.ok) {
        notify("err", json.error || "Upload failed");
        return null;
      }
      notify("ok", "Uploaded to Supabase Storage");
      return String(json.url);
    } finally {
      setBusy(false);
    }
  }

  /* --------------------------------------------------------------------------
   * TAB 1: PROBLEM / SOLUTION FORM STATE (CREATE & EDIT)
   * ------------------------------------------------------------------------ */
  const [editingItemId, setEditingItemId] = useState<string | null>(null);
  const [itemColId, setItemColId] = useState(defaultColId);
  const [itemSecId, setItemSecId] = useState("");
  const [itemTitle, setItemTitle] = useState("");
  const [itemEpisode, setItemEpisode] = useState("");
  const [itemDiff, setItemDiff] = useState<Difficulty>("Easy");
  const [itemPackageTier, setItemPackageTier] = useState("");
  const [itemStatement, setItemStatement] = useState("");
  const [itemAnswer, setItemAnswer] = useState("");
  const [itemCode, setItemCode] = useState("");
  const [itemLang, setItemLang] = useState("java");
  const [itemTime, setItemTime] = useState("");
  const [itemSpace, setItemSpace] = useState("");
  const [itemPracticeUrl, setItemPracticeUrl] = useState("");
  const [itemPracticePlatform, setItemPracticePlatform] = useState("");
  const [itemYoutubeUrl, setItemYoutubeUrl] = useState("");
  const [itemArticleUrl, setItemArticleUrl] = useState("");
  const [itemWhiteboardUrl, setItemWhiteboardUrl] = useState("");
  const [itemTags, setItemTags] = useState("");
  const [itemSortOrder, setItemSortOrder] = useState<number>(0);
  const [itemPublished, setItemPublished] = useState(true);
  const [bulkJson, setBulkJson] = useState("");

  /* Filters for Published Items List */
  const [listFilterCol, setListFilterCol] = useState(defaultColId || "ALL");
  const [listFilterDiff, setListFilterDiff] = useState<string>("ALL");
  const [listSearch, setListSearch] = useState("");

  /* --------------------------------------------------------------------------
   * TAB 2: SHEETS & SECTIONS FORM STATE (CREATE & EDIT)
   * ------------------------------------------------------------------------ */
  const [editingColId, setEditingColId] = useState<string | null>(null);
  const [colTitle, setColTitle] = useState("");
  const [colSlug, setColSlug] = useState("");
  const [colKind, setColKind] = useState<CollectionKind>("dsa_sheet");
  const [colDesc, setColDesc] = useState("");
  const [colBadge, setColBadge] = useState("CodeWithSpecter");
  const [colCover, setColCover] = useState("");
  const [colSortOrder, setColSortOrder] = useState<number>(1);
  const [colPublished, setColPublished] = useState(true);

  const [editingSecId, setEditingSecId] = useState<string | null>(null);
  const [secColId, setSecColId] = useState(defaultColId);
  const [secParentId, setSecParentId] = useState("");
  const [secTitle, setSecTitle] = useState("");
  const [secSortOrder, setSecSortOrder] = useState<number>(1);

  /* --------------------------------------------------------------------------
   * TAB 3: HOME SHOWCASE STATE (CREATE & EDIT)
   * ------------------------------------------------------------------------ */
  const [editingShowId, setEditingShowId] = useState<string | null>(null);
  const [showType, setShowType] = useState<"feature" | "marquee" | "faq">("marquee");
  const [showCategory, setShowCategory] = useState("DSA Sheets");
  const [showEyebrow, setShowEyebrow] = useState("");
  const [showTitle, setShowTitle] = useState("");
  const [showBody, setShowBody] = useState("");
  const [showBadge, setShowBadge] = useState("");

  const availableSections = useMemo(
    () => sections.filter((s) => s.collection_id === itemColId),
    [sections, itemColId]
  );

  const parentSectionOptions = useMemo(
    () => sections.filter((s) => s.collection_id === secColId && !s.parent_section_id),
    [sections, secColId]
  );

  const collectionMap = useMemo(() => {
    const map = new Map<string, Collection>();
    for (const c of collections) map.set(c.id, c);
    return map;
  }, [collections]);

  const sectionMap = useMemo(() => {
    const map = new Map<string, CollectionSection>();
    for (const s of sections) map.set(s.id, s);
    return map;
  }, [sections]);

  const filteredItems = useMemo(() => {
    const q = listSearch.trim().toLowerCase();
    return items.filter((it) => {
      if (listFilterCol !== "ALL" && it.collection_id !== listFilterCol) return false;
      if (listFilterDiff !== "ALL" && it.difficulty !== listFilterDiff) return false;
      if (q) {
        const hit =
          it.title.toLowerCase().includes(q) ||
          it.episode_label.toLowerCase().includes(q) ||
          it.package_tier.toLowerCase().includes(q) ||
          it.tags.some((t) => t.toLowerCase().includes(q));
        if (!hit) return false;
      }
      return true;
    });
  }, [items, listFilterCol, listFilterDiff, listSearch]);

  const slugify = (text: string) =>
    text
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "");

  function resetItemForm() {
    setEditingItemId(null);
    setItemTitle("");
    setItemEpisode("");
    setItemDiff("Easy");
    setItemPackageTier("");
    setItemStatement("");
    setItemAnswer("");
    setItemCode("");
    setItemTime("");
    setItemSpace("");
    setItemPracticeUrl("");
    setItemPracticePlatform("");
    setItemYoutubeUrl("");
    setItemArticleUrl("");
    setItemWhiteboardUrl("");
    setItemTags("");
    setItemSortOrder(items.length + 1);
    setItemPublished(true);
  }

  function loadItemForEdit(it: WorkspaceItem) {
    setEditingItemId(it.id);
    setItemColId(it.collection_id);
    setItemSecId(it.section_id ?? "");
    setItemTitle(it.title);
    setItemEpisode(it.episode_label || "");
    setItemDiff(it.difficulty);
    setItemPackageTier(it.package_tier || "");
    setItemStatement(it.problem_statement || "");
    setItemAnswer(it.answer_markdown || "");
    setItemCode(it.code_snippet || "");
    setItemLang(it.code_language || "java");
    setItemTime(it.time_complexity || "");
    setItemSpace(it.space_complexity || "");
    setItemPracticeUrl(it.practice_url || "");
    setItemPracticePlatform(it.practice_platform || "");
    setItemYoutubeUrl(it.youtube_url || "");
    setItemArticleUrl(it.article_url || "");
    setItemWhiteboardUrl(it.whiteboard_image_url || "");
    setItemTags((it.tags ?? []).join(", "));
    setItemSortOrder(it.sort_order ?? 1);
    setItemPublished(it.is_published);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function resetColForm() {
    setEditingColId(null);
    setColTitle("");
    setColSlug("");
    setColKind("dsa_sheet");
    setColDesc("");
    setColBadge("CodeWithSpecter");
    setColCover("");
    setColSortOrder(collections.length + 1);
    setColPublished(true);
  }

  function loadColForEdit(c: Collection) {
    setEditingColId(c.id);
    setColTitle(c.title);
    setColSlug(c.slug);
    setColKind(isYoutubeSeriesCol(c) ? "youtube_series" : c.kind);
    setColDesc(c.description || "");
    setColBadge(c.badge_text || "CodeWithSpecter");
    setColCover(c.cover_image_url || "");
    setColSortOrder(c.sort_order ?? 1);
    setColPublished(c.is_published);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  return (
    <div className="min-h-screen bg-zinc-50 dark:bg-[#09090B] text-black dark:text-white">
      <header className="sticky top-0 z-30 border-b border-zinc-200 dark:border-zinc-900 bg-white/90 dark:bg-[#09090B]/90 backdrop-blur-md px-6 py-4">
        <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <Link
              href="/preparation"
              className="inline-flex items-center gap-1.5 text-xs font-medium text-zinc-500 hover:text-black dark:hover:text-white"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Workspace</span>
            </Link>
            <h1 className="text-lg md:text-xl font-bold">
              CodeWithSpecter <span className="text-[#FF6000]">Admin CMS</span>
            </h1>
          </div>

          <div className="flex items-center gap-4 text-xs text-zinc-500">
            <span className="hidden sm:inline">
              {collections.length} Sheets · {sections.length} Sections · {items.length} Problems
            </span>
            <span className="font-mono">{props.adminEmail}</span>
          </div>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-4 md:px-6 py-8 space-y-6">
        {toast && (
          <div
            className={cn(
              "rounded-xl border px-4 py-3 text-xs font-medium flex items-center gap-2",
              toast.type === "ok"
                ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-500"
                : "border-red-500/40 bg-red-500/10 text-red-500"
            )}
          >
            {toast.type === "ok" ? (
              <CheckCircle2 className="w-4 h-4" />
            ) : (
              <AlertCircle className="w-4 h-4" />
            )}
            <span>{toast.msg}</span>
          </div>
        )}

        <div className="flex flex-wrap gap-2">
          {(
            [
              ["items", `Problems & Solutions (${items.length})`, Code2],
              ["collections", `Sheets & Sections (${collections.length})`, FolderKanban],
              ["home", "Home Page & Branding", LayoutTemplate],
            ] as const
          ).map(([key, label, Icon]) => (
            <button
              key={key}
              type="button"
              onClick={() => setTab(key)}
              className={cn(
                "inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border text-xs font-semibold transition-colors cursor-pointer",
                tab === key
                  ? "border-[#FF6000] bg-[#FF6000]/10 text-[#FF6000]"
                  : "border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 text-zinc-500 hover:text-black dark:hover:text-white"
              )}
            >
              <Icon className="w-4 h-4" />
              <span>{label}</span>
            </button>
          ))}
        </div>

        {/* ====================================================================
         * TAB 1: PROBLEMS & SOLUTIONS (CREATE / EDIT / FILTER / BULK JSON)
         * ================================================================== */}
        {tab === "items" && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                if (!itemColId || !itemTitle.trim()) return;
                const payload: Record<string, unknown> = {
                  collection_id: itemColId,
                  section_id: itemSecId || null,
                  title: itemTitle.trim(),
                  episode_label: itemEpisode.trim(),
                  difficulty: itemDiff,
                  problem_statement: itemStatement,
                  answer_markdown: itemAnswer,
                  code_snippet: itemCode,
                  code_language: itemLang || "java",
                  time_complexity: itemTime.trim(),
                  space_complexity: itemSpace.trim(),
                  practice_url: itemPracticeUrl.trim() || null,
                  practice_platform: itemPracticePlatform.trim(),
                  youtube_url: itemYoutubeUrl.trim() || null,
                  article_url: itemArticleUrl.trim() || null,
                  whiteboard_image_url: itemWhiteboardUrl.trim() || null,
                  package_tier: itemPackageTier.trim(),
                  tags: itemTags
                    .split(",")
                    .map((t) => t.trim())
                    .filter(Boolean),
                  sort_order: itemSortOrder > 0 ? itemSortOrder : items.length + 1,
                  is_published: itemPublished,
                  updated_at: new Date().toISOString(),
                };
                if (editingItemId) {
                  payload.id = editingItemId;
                }

                const res = await mutateCms("items", "upsert", { payload });
                if (res?.data) {
                  if (editingItemId) {
                    setItems((prev) =>
                      prev.map((x) => (x.id === res.data.id ? res.data : x))
                    );
                  } else {
                    setItems((prev) => [res.data, ...prev]);
                  }
                  resetItemForm();
                }
              }}
              className="lg:col-span-6 rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 p-6 space-y-4"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-base font-bold">
                  {editingItemId
                    ? "Edit Series Lesson / Problem"
                    : "Upload YouTube Note, Tutorial or Problem"}
                </h2>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      setItemDiff("Beginner");
                      setItemLang("java");
                      setItemStatement(
                        "Topic Overview: Explain what this concept solves, how Java executes it in memory/JVM, and when to use it."
                      );
                      setItemAnswer(
                        "### Key Concept Breakdown\n1. Why it matters\n2. Syntax & Rules\n3. Common Mistake to Avoid\n\n### Example Walkthrough\n- Step 1: ...\n- Step 2: ..."
                      );
                      setItemCode(
                        'import java.util.*;\n\npublic class Main {\n    public static void main(String[] args) {\n        System.out.println("Topic Example Ready!");\n    }\n}'
                      );
                    }}
                    className="px-2.5 py-1 rounded-lg border border-[#6C47FF]/35 bg-[#6C47FF]/10 text-[#6C47FF] text-[11px] font-semibold hover:bg-[#6C47FF]/20 cursor-pointer"
                  >
                    + Topic Note Template
                  </button>
                  {editingItemId && (
                    <button
                      type="button"
                      onClick={resetItemForm}
                      className="inline-flex items-center gap-1 text-xs text-zinc-500 hover:text-black dark:hover:text-white cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                      <span>Cancel Edit</span>
                    </button>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <select
                  value={itemColId}
                  onChange={(e) => {
                    setItemColId(e.target.value);
                    setItemSecId("");
                  }}
                  className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-black px-3 py-2.5 text-xs"
                >
                  <option value="">Select Target Series / Sheet...</option>
                  {collections.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.title} ({isYoutubeSeriesCol(c) ? "YouTube Series" : c.kind})
                    </option>
                  ))}
                </select>

                <select
                  value={itemSecId}
                  onChange={(e) => setItemSecId(e.target.value)}
                  className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-black px-3 py-2.5 text-xs"
                >
                  <option value="">No Section (Flat Table)</option>
                  {availableSections.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.parent_section_id ? "↳ " : ""}
                      {s.title}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                <input
                  type="text"
                  required
                  value={itemTitle}
                  onChange={(e) => setItemTitle(e.target.value)}
                  placeholder="Problem Title"
                  className="sm:col-span-3 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-black px-3 py-2.5 text-xs"
                />
                <input
                  type="text"
                  value={itemEpisode}
                  onChange={(e) => setItemEpisode(e.target.value)}
                  placeholder="Ep 01"
                  className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-black px-3 py-2.5 text-xs"
                />
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <select
                  value={itemDiff}
                  onChange={(e) => setItemDiff(e.target.value as Difficulty)}
                  className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-black px-3 py-2.5 text-xs"
                >
                  <option value="Beginner">Beginner</option>
                  <option value="Easy">Easy</option>
                  <option value="Medium">Medium</option>
                  <option value="Hard">Hard</option>
                </select>
                <input
                  type="text"
                  value={itemLang}
                  onChange={(e) => setItemLang(e.target.value)}
                  placeholder="java / sql"
                  className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-black px-3 py-2.5 text-xs"
                />
                <input
                  type="text"
                  value={itemTime}
                  onChange={(e) => setItemTime(e.target.value)}
                  placeholder="Time: O(n)"
                  className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-black px-3 py-2.5 text-xs"
                />
                <input
                  type="text"
                  value={itemSpace}
                  onChange={(e) => setItemSpace(e.target.value)}
                  placeholder="Space: O(1)"
                  className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-black px-3 py-2.5 text-xs"
                />
              </div>

              <textarea
                rows={2}
                value={itemStatement}
                onChange={(e) => setItemStatement(e.target.value)}
                placeholder="Problem statement / goal..."
                className="w-full rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-black px-3 py-2.5 text-xs"
              />

              <textarea
                rows={3}
                value={itemAnswer}
                onChange={(e) => setItemAnswer(e.target.value)}
                placeholder="Intuition / dry run / step-by-step explanation..."
                className="w-full rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-black px-3 py-2.5 text-xs"
              />

              <textarea
                rows={6}
                value={itemCode}
                onChange={(e) => setItemCode(e.target.value)}
                placeholder="Paste Java or SQL solution code..."
                className="w-full rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-black px-3 py-2.5 text-xs font-mono"
              />

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input
                  type="url"
                  value={itemYoutubeUrl}
                  onChange={(e) => setItemYoutubeUrl(e.target.value)}
                  placeholder="YouTube Video / Timestamp URL"
                  className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-black px-3 py-2.5 text-xs"
                />
                <input
                  type="url"
                  value={itemArticleUrl}
                  onChange={(e) => setItemArticleUrl(e.target.value)}
                  placeholder="Notes / Reference Article URL (optional)"
                  className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-black px-3 py-2.5 text-xs"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input
                  type="url"
                  value={itemPracticeUrl}
                  onChange={(e) => setItemPracticeUrl(e.target.value)}
                  placeholder="Practice URL (LeetCode / GFG)"
                  className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-black px-3 py-2.5 text-xs"
                />
                <input
                  type="text"
                  value={itemPracticePlatform}
                  onChange={(e) => setItemPracticePlatform(e.target.value)}
                  placeholder="Platform Name (e.g., LeetCode)"
                  className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-black px-3 py-2.5 text-xs"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <input
                  type="text"
                  value={itemPackageTier}
                  onChange={(e) => setItemPackageTier(e.target.value)}
                  placeholder="Package Tier (3 - 5 LPA)"
                  className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-black px-3 py-2.5 text-xs"
                />
                <input
                  type="text"
                  value={itemTags}
                  onChange={(e) => setItemTags(e.target.value)}
                  placeholder="Topics (Arrays, SQL)"
                  className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-black px-3 py-2.5 text-xs"
                />
                <div className="flex items-center gap-2">
                  <input
                    type="number"
                    min={1}
                    value={itemSortOrder || ""}
                    onChange={(e) => setItemSortOrder(Number(e.target.value) || 0)}
                    placeholder="Order #"
                    className="w-20 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-black px-2.5 py-2.5 text-xs"
                  />
                  <label className="inline-flex items-center gap-1.5 text-xs cursor-pointer">
                    <input
                      type="checkbox"
                      checked={itemPublished}
                      onChange={(e) => setItemPublished(e.target.checked)}
                    />
                    <span>Live</span>
                  </label>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <input
                  type="url"
                  value={itemWhiteboardUrl}
                  onChange={(e) => setItemWhiteboardUrl(e.target.value)}
                  placeholder="Whiteboard Diagram URL (or upload PNG/JPG)"
                  className="flex-1 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-black px-3 py-2.5 text-xs"
                />
                <label className="inline-flex items-center gap-1.5 px-3 py-2.5 rounded-xl border border-zinc-200 dark:border-zinc-800 text-xs font-semibold cursor-pointer hover:border-[#FF6000]">
                  <Upload className="w-3.5 h-3.5" />
                  <span>Upload Diagram</span>
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={async (e) => {
                      const f = e.target.files?.[0];
                      if (!f) return;
                      const url = await uploadAsset(f, "whiteboards");
                      if (url) setItemWhiteboardUrl(url);
                    }}
                  />
                </label>
              </div>

              <button
                type="submit"
                disabled={busy || !itemColId}
                className="w-full inline-flex items-center justify-center gap-2 py-3 rounded-xl bg-[#FF6000] text-white text-xs font-bold hover:opacity-90 disabled:opacity-50 cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>{editingItemId ? "Save Changes to Problem" : "Publish Problem & Solution"}</span>
              </button>
            </form>

            {/* Right column: Manage Existing Problems + Bulk JSON */}
            <div className="lg:col-span-6 space-y-6">
              <div className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 p-6 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-base font-bold">
                    Manage Problems ({filteredItems.length} of {items.length})
                  </h3>
                  {listFilterCol !== "ALL" && collectionMap.get(listFilterCol) && (
                    <Link
                      href={getCollectionHref(collectionMap.get(listFilterCol)!)}
                      className="inline-flex items-center gap-1 text-xs text-[#6C47FF] hover:underline"
                    >
                      <span>Open Live Sheet</span>
                      <ExternalLink className="w-3.5 h-3.5" />
                    </Link>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  <select
                    value={listFilterCol}
                    onChange={(e) => setListFilterCol(e.target.value)}
                    className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-black px-3 py-2 text-xs"
                  >
                    <option value="ALL">All Sheets</option>
                    {collections.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.title}
                      </option>
                    ))}
                  </select>

                  <select
                    value={listFilterDiff}
                    onChange={(e) => setListFilterDiff(e.target.value)}
                    className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-black px-3 py-2 text-xs"
                  >
                    <option value="ALL">All Levels</option>
                    <option value="Beginner">Beginner</option>
                    <option value="Easy">Easy</option>
                    <option value="Medium">Medium</option>
                    <option value="Hard">Hard</option>
                  </select>

                  <div className="relative">
                    <Search className="w-3.5 h-3.5 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={listSearch}
                      onChange={(e) => setListSearch(e.target.value)}
                      placeholder="Filter title..."
                      className="w-full pl-8 pr-3 py-2 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-black text-xs"
                    />
                  </div>
                </div>

                <div className="max-h-[430px] overflow-y-auto divide-y divide-zinc-200 dark:divide-zinc-900">
                  {filteredItems.slice(0, 150).map((it) => {
                    const col = collectionMap.get(it.collection_id);
                    const sec = it.section_id ? sectionMap.get(it.section_id) : null;
                    return (
                      <div
                        key={it.id}
                        className="py-2.5 flex items-center justify-between gap-3 text-xs"
                      >
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-2">
                            <span className="font-mono text-[10px] text-zinc-400">
                              #{it.sort_order}
                            </span>
                            <p className="font-semibold truncate">{it.title}</p>
                            {!it.is_published && (
                              <span className="px-1.5 py-0.5 rounded bg-zinc-500/20 text-zinc-400 text-[10px]">
                                Draft
                              </span>
                            )}
                          </div>
                          <p className="text-[11px] text-zinc-500 truncate mt-0.5">
                            {col?.title || "Sheet"}
                            {sec ? ` · ${sec.title}` : ""}
                            {it.episode_label ? ` · ${it.episode_label}` : ""} ·{" "}
                            {it.difficulty}
                            {it.package_tier ? ` · ${it.package_tier}` : ""}
                          </p>
                        </div>

                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            onClick={() => loadItemForEdit(it)}
                            title="Edit problem & solution"
                            className="p-1.5 text-zinc-500 hover:text-black dark:hover:text-white hover:bg-zinc-100 dark:hover:bg-zinc-900 rounded-lg cursor-pointer"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            title={it.is_published ? "Unpublish (Hide)" : "Publish"}
                            onClick={async () => {
                              const r = await mutateCms("items", "upsert", {
                                payload: {
                                  ...it,
                                  is_published: !it.is_published,
                                  updated_at: new Date().toISOString(),
                                },
                              });
                              if (r?.data) {
                                setItems((p) =>
                                  p.map((x) => (x.id === it.id ? r.data : x))
                                );
                              }
                            }}
                            className="p-1.5 text-zinc-500 hover:text-[#6C47FF] hover:bg-zinc-100 dark:hover:bg-zinc-900 rounded-lg cursor-pointer"
                          >
                            {it.is_published ? (
                              <Eye className="w-3.5 h-3.5" />
                            ) : (
                              <EyeOff className="w-3.5 h-3.5" />
                            )}
                          </button>
                          <button
                            type="button"
                            onClick={async () => {
                              const res = await mutateCms("items", "delete", { id: it.id });
                              if (res) {
                                setItems((p) => p.filter((x) => x.id !== it.id));
                                if (editingItemId === it.id) resetItemForm();
                              }
                            }}
                            title="Delete problem"
                            className="p-1.5 text-red-500 hover:bg-red-500/10 rounded-lg cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 p-6 space-y-3">
                <h2 className="text-base font-bold flex items-center gap-2">
                  <FileJson className="w-4 h-4 text-[#6C47FF]" />
                  <span>Bulk JSON Importer</span>
                </h2>
                <p className="text-xs text-zinc-500">
                  Imports directly into the currently selected Sheet &amp; Section above.
                  Supports <code>title</code>, <code>episode_label</code>, <code>difficulty</code>,{" "}
                  <code>package_tier</code>, <code>tags</code>, <code>answer_markdown</code>,{" "}
                  <code>code_snippet</code>, <code>code_language</code>, <code>youtube_url</code>,{" "}
                  <code>practice_url</code>.
                </p>
                <textarea
                  rows={4}
                  value={bulkJson}
                  onChange={(e) => setBulkJson(e.target.value)}
                  placeholder={`[{"title":"Reverse Array","episode_label":"Ep 03","difficulty":"Easy","tags":["Arrays"],"code_snippet":"...","youtube_url":"..."}]`}
                  className="w-full rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-black px-3 py-2 text-xs font-mono"
                />
                <button
                  type="button"
                  disabled={busy || !itemColId || !bulkJson.trim()}
                  onClick={async () => {
                    try {
                      const arr = JSON.parse(bulkJson);
                      if (!Array.isArray(arr)) throw new Error("Expected JSON array");
                      const rows = arr.map((r, i) => ({
                        collection_id: itemColId,
                        section_id: r.section_id || itemSecId || null,
                        title: String(r.title || `Item ${i + 1}`),
                        episode_label: String(r.episode_label || ""),
                        difficulty: r.difficulty || "Easy",
                        problem_statement: String(r.problem_statement || ""),
                        answer_markdown: String(r.answer_markdown || ""),
                        code_snippet: String(r.code_snippet || ""),
                        code_language: String(r.code_language || "java"),
                        time_complexity: String(r.time_complexity || ""),
                        space_complexity: String(r.space_complexity || ""),
                        practice_url: r.practice_url || null,
                        practice_platform: String(r.practice_platform || ""),
                        youtube_url: r.youtube_url || null,
                        article_url: r.article_url || null,
                        package_tier: String(r.package_tier || ""),
                        tags: Array.isArray(r.tags) ? r.tags : [],
                        sort_order: items.length + i + 1,
                        is_published: true,
                      }));
                      const res = await mutateCms("items", "insert_many", { rows });
                      if (res?.data) {
                        setItems((prev) => [...res.data, ...prev]);
                        setBulkJson("");
                      }
                    } catch (err) {
                      notify(
                        "err",
                        err instanceof Error ? err.message : "Invalid JSON"
                      );
                    }
                  }}
                  className="px-4 py-2 rounded-xl bg-[#6C47FF] text-white text-xs font-bold cursor-pointer disabled:opacity-50"
                >
                  Import JSON Batch
                </button>
              </div>
            </div>
          </div>
        )}

        {/* ====================================================================
         * TAB 2: SHEETS & SECTIONS (CREATE / EDIT / TREE MANAGEMENT)
         * ================================================================== */}
        {tab === "collections" && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                if (!colTitle.trim()) return;
                const isYt = colKind === "youtube_series";
                const payload: Record<string, unknown> = {
                  title: colTitle.trim(),
                  slug: colSlug.trim() || slugify(colTitle),
                  kind: isYt ? "dsa_sheet" : colKind,
                  sub_category: isYt ? "youtube_series" : "",
                  description: colDesc.trim(),
                  badge_text: colBadge.trim(),
                  cover_image_url: colCover.trim() || null,
                  sort_order: colSortOrder > 0 ? colSortOrder : collections.length + 1,
                  is_published: colPublished,
                  updated_at: new Date().toISOString(),
                };
                if (editingColId) payload.id = editingColId;

                const res = await mutateCms("collections", "upsert", { payload });
                if (res?.data) {
                  if (editingColId) {
                    setCollections((prev) =>
                      prev.map((x) => (x.id === res.data.id ? res.data : x))
                    );
                  } else {
                    setCollections((prev) => [...prev, res.data]);
                  }
                  if (!itemColId) setItemColId(res.data.id);
                  if (!secColId) setSecColId(res.data.id);
                  resetColForm();
                }
              }}
              className="lg:col-span-5 rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 p-6 space-y-4"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-base font-bold">
                  {editingColId ? "Edit Series / Sheet" : "Create YouTube Series / Sheet"}
                </h2>
                <div className="flex items-center gap-2">
                  {!editingColId && (
                    <button
                      type="button"
                      onClick={() => {
                        setColKind("youtube_series");
                        setColBadge("HeyNagaraju · YouTube Series");
                      }}
                      className="px-2.5 py-1 rounded-lg bg-[#FF6000]/10 text-[#FF6000] text-[11px] font-semibold hover:bg-[#FF6000]/20 cursor-pointer"
                    >
                      + YouTube Series Preset
                    </button>
                  )}
                  {editingColId && (
                    <button
                      type="button"
                      onClick={resetColForm}
                      className="inline-flex items-center gap-1 text-xs text-zinc-500 hover:text-black dark:hover:text-white cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                      <span>Cancel</span>
                    </button>
                  )}
                </div>
              </div>

              <input
                type="text"
                required
                value={colTitle}
                onChange={(e) => {
                  setColTitle(e.target.value);
                  if (!editingColId && !colSlug) setColSlug(slugify(e.target.value));
                }}
                placeholder="Sheet Name (e.g., Java Episode Series Sheet)"
                className="w-full rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-black px-3 py-2.5 text-xs"
              />
              <div className="grid grid-cols-2 gap-3">
                <input
                  type="text"
                  value={colSlug}
                  onChange={(e) => setColSlug(e.target.value)}
                  placeholder="slug (java-episode-sheet)"
                  className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-black px-3 py-2.5 text-xs font-mono"
                />
                <select
                  value={colKind}
                  onChange={(e) => setColKind(e.target.value as CollectionKind)}
                  className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-black px-3 py-2.5 text-xs"
                >
                  {COLLECTION_KINDS.map((k) => (
                    <option key={k.value} value={k.value}>
                      {k.label}
                    </option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-3 gap-3">
                <input
                  type="text"
                  value={colBadge}
                  onChange={(e) => setColBadge(e.target.value)}
                  placeholder="By / Badge"
                  className="col-span-2 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-black px-3 py-2.5 text-xs"
                />
                <input
                  type="number"
                  min={1}
                  value={colSortOrder || ""}
                  onChange={(e) => setColSortOrder(Number(e.target.value) || 1)}
                  placeholder="Order"
                  className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-black px-3 py-2.5 text-xs"
                />
              </div>
              <textarea
                rows={3}
                value={colDesc}
                onChange={(e) => setColDesc(e.target.value)}
                placeholder="Sheet description shown under the title..."
                className="w-full rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-black px-3 py-2.5 text-xs"
              />
              <div className="flex gap-2">
                <input
                  type="url"
                  value={colCover}
                  onChange={(e) => setColCover(e.target.value)}
                  placeholder="16:9 Cover image URL (optional)"
                  className="flex-1 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-black px-3 py-2.5 text-xs"
                />
                <label className="px-3 py-2.5 rounded-xl border border-zinc-200 dark:border-zinc-800 text-xs font-semibold cursor-pointer hover:border-[#FF6000]">
                  Upload Cover
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={async (e) => {
                      const f = e.target.files?.[0];
                      if (!f) return;
                      const u = await uploadAsset(f, "covers");
                      if (u) setColCover(u);
                    }}
                  />
                </label>
              </div>
              <label className="inline-flex items-center gap-2 text-xs cursor-pointer">
                <input
                  type="checkbox"
                  checked={colPublished}
                  onChange={(e) => setColPublished(e.target.checked)}
                />
                <span>Published (visible in workspace)</span>
              </label>
              <button
                type="submit"
                disabled={busy}
                className="w-full py-2.5 rounded-xl bg-[#FF6000] text-white text-xs font-bold cursor-pointer"
              >
                {editingColId ? "Update Sheet" : "Create Sheet"}
              </button>
            </form>

            <div className="lg:col-span-7 space-y-6">
              {/* Sections Form (Create & Edit) */}
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  if (!secColId || !secTitle.trim()) return;
                  const payload: Record<string, unknown> = {
                    collection_id: secColId,
                    parent_section_id: secParentId || null,
                    title: secTitle.trim(),
                    sort_order: secSortOrder > 0 ? secSortOrder : sections.length + 1,
                  };
                  if (editingSecId) payload.id = editingSecId;

                  const res = await mutateCms("collection_sections", "upsert", { payload });
                  if (res?.data) {
                    if (editingSecId) {
                      setSections((prev) =>
                        prev.map((x) => (x.id === res.data.id ? res.data : x))
                      );
                    } else {
                      setSections((prev) => [...prev, res.data]);
                    }
                    setEditingSecId(null);
                    setSecTitle("");
                    setSecParentId("");
                  }
                }}
                className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 p-6 space-y-3"
              >
                <div className="flex items-center justify-between">
                  <h2 className="text-base font-bold">
                    {editingSecId ? "Edit Section" : "Add Topic / Module Accordion Section"}
                  </h2>
                  {editingSecId && (
                    <button
                      type="button"
                      onClick={() => {
                        setEditingSecId(null);
                        setSecTitle("");
                        setSecParentId("");
                      }}
                      className="text-xs text-zinc-500 cursor-pointer"
                    >
                      Cancel
                    </button>
                  )}
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <select
                    value={secColId}
                    onChange={(e) => {
                      setSecColId(e.target.value);
                      setSecParentId("");
                    }}
                    className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-black px-3 py-2.5 text-xs"
                  >
                    <option value="">Select Sheet...</option>
                    {collections.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.title}
                      </option>
                    ))}
                  </select>
                  <select
                    value={secParentId}
                    onChange={(e) => setSecParentId(e.target.value)}
                    className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-black px-3 py-2.5 text-xs"
                  >
                    <option value="">Top-Level Accordion (No Parent)</option>
                    {parentSectionOptions.map((s) => (
                      <option key={s.id} value={s.id}>
                        Sub-section inside: {s.title}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="flex gap-3">
                  <input
                    type="text"
                    required
                    value={secTitle}
                    onChange={(e) => setSecTitle(e.target.value)}
                    placeholder="Section Title (e.g., Step 2: Loops & Pattern Printing)"
                    className="flex-1 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-black px-3 py-2.5 text-xs"
                  />
                  <input
                    type="number"
                    min={1}
                    value={secSortOrder || ""}
                    onChange={(e) => setSecSortOrder(Number(e.target.value) || 1)}
                    placeholder="#"
                    className="w-16 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-black px-2.5 py-2.5 text-xs"
                  />
                  <button
                    type="submit"
                    disabled={busy}
                    className="px-4 py-2 rounded-xl bg-black dark:bg-white text-white dark:text-black text-xs font-bold cursor-pointer"
                  >
                    {editingSecId ? "Update" : "Add Section"}
                  </button>
                </div>
              </form>

              {/* Sheets & Their Section Tree */}
              <div className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 p-6 space-y-4">
                <h3 className="text-sm font-bold">
                  All Sheets &amp; Sections ({collections.length})
                </h3>
                <div className="space-y-4 max-h-[480px] overflow-y-auto pr-1">
                  {collections.map((c) => {
                    const colSecs = sections.filter((s) => s.collection_id === c.id);
                    const colCount = items.filter((i) => i.collection_id === c.id).length;
                    return (
                      <div
                        key={c.id}
                        className="rounded-xl border border-zinc-200 dark:border-zinc-800/80 p-4 space-y-2.5"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                          <div>
                            <p className="font-bold text-sm">{c.title}</p>
                            <p className="text-[11px] text-zinc-500">
                              {isYoutubeSeriesCol(c) ? "youtube_series" : c.kind} · /{c.slug} ·{" "}
                              {colCount} items · {c.is_published ? "Live" : "Hidden"}
                            </p>
                          </div>
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => {
                                setItemColId(c.id);
                                setListFilterCol(c.id);
                                setTab("items");
                              }}
                              className="px-2.5 py-1 rounded-lg bg-[#FF6000]/10 text-[#FF6000] font-semibold cursor-pointer"
                            >
                              + Add Problems
                            </button>
                            <Link
                              href={getCollectionHref(c)}
                              className="p-1.5 text-zinc-500 hover:text-black dark:hover:text-white rounded-lg"
                              title="View sheet"
                            >
                              <ExternalLink className="w-3.5 h-3.5" />
                            </Link>
                            <button
                              type="button"
                              onClick={() => loadColForEdit(c)}
                              className="p-1.5 text-zinc-500 hover:text-black dark:hover:text-white rounded-lg cursor-pointer"
                              title="Edit sheet"
                            >
                              <Pencil className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={async () => {
                                const r = await mutateCms("collections", "delete", { id: c.id });
                                if (r) setCollections((p) => p.filter((x) => x.id !== c.id));
                              }}
                              className="p-1.5 text-red-500 hover:bg-red-500/10 rounded-lg cursor-pointer"
                              title="Delete sheet"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>

                        {colSecs.length > 0 && (
                          <div className="pl-3 border-l border-zinc-200 dark:border-zinc-800 space-y-1">
                            {colSecs.map((s) => (
                              <div
                                key={s.id}
                                className="flex items-center justify-between text-[11px] py-1 text-zinc-500 dark:text-zinc-400"
                              >
                                <span className="truncate">
                                  {s.parent_section_id ? "↳ " : "• "}
                                  {s.title}
                                </span>
                                <span className="flex items-center gap-1 shrink-0">
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setEditingSecId(s.id);
                                      setSecColId(s.collection_id);
                                      setSecParentId(s.parent_section_id || "");
                                      setSecTitle(s.title);
                                      setSecSortOrder(s.sort_order ?? 1);
                                    }}
                                    className="p-1 hover:text-white cursor-pointer"
                                    title="Edit section"
                                  >
                                    <Pencil className="w-3 h-3" />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={async () => {
                                      const r = await mutateCms("collection_sections", "delete", {
                                        id: s.id,
                                      });
                                      if (r) setSections((p) => p.filter((x) => x.id !== s.id));
                                    }}
                                    className="p-1 text-red-500 cursor-pointer"
                                    title="Delete section"
                                  >
                                    <Trash2 className="w-3 h-3" />
                                  </button>
                                </span>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ====================================================================
         * TAB 3: HOME PAGE & SITE BRANDING
         * ================================================================== */}
        {tab === "home" && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                await mutateCms("site_settings", "upsert", {
                  payload: { ...settings, id: "default", updated_at: new Date().toISOString() },
                });
              }}
              className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 p-6 space-y-3"
            >
              <h2 className="text-base font-bold">Site Branding, Hero &amp; Navigation</h2>
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="text"
                  value={settings.brand_name}
                  onChange={(e) => setSettings((s) => ({ ...s, brand_name: e.target.value }))}
                  placeholder="Brand name"
                  className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-black px-3 py-2 text-xs"
                />
                <input
                  type="text"
                  value={settings.hero_badge_text}
                  onChange={(e) =>
                    setSettings((s) => ({ ...s, hero_badge_text: e.target.value }))
                  }
                  placeholder="Hero top pill text"
                  className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-black px-3 py-2 text-xs"
                />
              </div>
              <div className="grid grid-cols-3 gap-2">
                <input
                  type="text"
                  value={settings.hero_title_before}
                  onChange={(e) =>
                    setSettings((s) => ({ ...s, hero_title_before: e.target.value }))
                  }
                  placeholder="Before"
                  className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-black px-3 py-2 text-xs"
                />
                <input
                  type="text"
                  value={settings.hero_title_highlight}
                  onChange={(e) =>
                    setSettings((s) => ({ ...s, hero_title_highlight: e.target.value }))
                  }
                  placeholder="Gradient highlight"
                  className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-black px-3 py-2 text-xs"
                />
                <input
                  type="text"
                  value={settings.hero_title_after}
                  onChange={(e) =>
                    setSettings((s) => ({ ...s, hero_title_after: e.target.value }))
                  }
                  placeholder="Line 2"
                  className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-black px-3 py-2 text-xs"
                />
              </div>
              <textarea
                rows={2}
                value={settings.hero_subtitle}
                onChange={(e) =>
                  setSettings((s) => ({ ...s, hero_subtitle: e.target.value }))
                }
                className="w-full rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-black px-3 py-2 text-xs"
              />
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="text"
                  value={settings.primary_cta_label}
                  onChange={(e) =>
                    setSettings((s) => ({ ...s, primary_cta_label: e.target.value }))
                  }
                  placeholder="Primary CTA"
                  className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-black px-3 py-2 text-xs"
                />
                <input
                  type="text"
                  value={settings.secondary_cta_label}
                  onChange={(e) =>
                    setSettings((s) => ({ ...s, secondary_cta_label: e.target.value }))
                  }
                  placeholder="Secondary CTA"
                  className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-black px-3 py-2 text-xs"
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="url"
                  value={settings.youtube_url}
                  onChange={(e) =>
                    setSettings((s) => ({ ...s, youtube_url: e.target.value }))
                  }
                  placeholder="YouTube Channel URL"
                  className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-black px-3 py-2 text-xs"
                />
                <input
                  type="text"
                  value={settings.footer_tagline}
                  onChange={(e) =>
                    setSettings((s) => ({ ...s, footer_tagline: e.target.value }))
                  }
                  placeholder="Footer tagline"
                  className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-black px-3 py-2 text-xs"
                />
              </div>
              <div className="flex items-center gap-6 text-xs pt-1">
                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={settings.show_marquee}
                    onChange={(e) =>
                      setSettings((s) => ({ ...s, show_marquee: e.target.checked }))
                    }
                  />
                  <span>Show Marquee</span>
                </label>
                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={settings.show_faq}
                    onChange={(e) =>
                      setSettings((s) => ({ ...s, show_faq: e.target.checked }))
                    }
                  />
                  <span>Show FAQ</span>
                </label>
              </div>
              <button
                type="submit"
                className="w-full py-2.5 rounded-xl bg-[#FF6000] text-white text-xs font-bold cursor-pointer"
              >
                Save Home Settings
              </button>
            </form>

            <div className="space-y-6">
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  const payload: Record<string, unknown> = {
                    block_type: showType,
                    category: showCategory.trim(),
                    eyebrow: showEyebrow.trim(),
                    title: showTitle.trim(),
                    body: showBody.trim(),
                    badge_meta: showBadge.trim(),
                    row_group: 1,
                    sort_order: showcase.length + 1,
                    is_published: true,
                  };
                  if (editingShowId) payload.id = editingShowId;
                  const res = await mutateCms("home_showcase_items", "upsert", { payload });
                  if (res?.data) {
                    if (editingShowId) {
                      setShowcase((p) =>
                        p.map((x) => (x.id === res.data.id ? res.data : x))
                      );
                    } else {
                      setShowcase((p) => [...p, res.data]);
                    }
                    setEditingShowId(null);
                    setShowTitle("");
                    setShowBody("");
                    setShowEyebrow("");
                    setShowBadge("");
                  }
                }}
                className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 p-6 space-y-3"
              >
                <div className="flex items-center justify-between">
                  <h2 className="text-base font-bold">
                    {editingShowId ? "Edit Showcase Block" : "Add Home Marquee / FAQ / Feature"}
                  </h2>
                  {editingShowId && (
                    <button
                      type="button"
                      onClick={() => {
                        setEditingShowId(null);
                        setShowTitle("");
                        setShowBody("");
                      }}
                      className="text-xs text-zinc-500 cursor-pointer"
                    >
                      Cancel
                    </button>
                  )}
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <select
                    value={showType}
                    onChange={(e) =>
                      setShowType(e.target.value as "feature" | "marquee" | "faq")
                    }
                    className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-black px-3 py-2 text-xs"
                  >
                    <option value="marquee">Marquee Card</option>
                    <option value="faq">FAQ Question</option>
                    <option value="feature">Feature Bento Cell</option>
                  </select>
                  <input
                    type="text"
                    value={showCategory}
                    onChange={(e) => setShowCategory(e.target.value)}
                    placeholder="Category"
                    className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-black px-3 py-2 text-xs"
                  />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="text"
                    value={showEyebrow}
                    onChange={(e) => setShowEyebrow(e.target.value)}
                    placeholder="Eyebrow"
                    className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-black px-3 py-2 text-xs"
                  />
                  <input
                    type="text"
                    value={showBadge}
                    onChange={(e) => setShowBadge(e.target.value)}
                    placeholder="Badge label"
                    className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-black px-3 py-2 text-xs"
                  />
                </div>
                <input
                  type="text"
                  required
                  value={showTitle}
                  onChange={(e) => setShowTitle(e.target.value)}
                  placeholder="Heading / Question"
                  className="w-full rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-black px-3 py-2 text-xs"
                />
                <textarea
                  rows={2}
                  required
                  value={showBody}
                  onChange={(e) => setShowBody(e.target.value)}
                  placeholder="Description / Answer"
                  className="w-full rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-black px-3 py-2 text-xs"
                />
                <button
                  type="submit"
                  className="w-full py-2.5 rounded-xl bg-black dark:bg-white text-white dark:text-black text-xs font-bold cursor-pointer"
                >
                  {editingShowId ? "Update Block" : "Add Home Block"}
                </button>
              </form>

              {showcase.length > 0 && (
                <div className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 p-6 space-y-2 max-h-64 overflow-y-auto">
                  <h3 className="text-sm font-bold">
                    Custom Home Blocks ({showcase.length})
                  </h3>
                  {showcase.map((item) => (
                    <div
                      key={item.id}
                      className="flex items-center justify-between py-2 border-b last:border-b-0 border-zinc-200 dark:border-zinc-900 text-xs"
                    >
                      <div className="min-w-0">
                        <p className="font-semibold truncate">{item.title}</p>
                        <p className="text-[11px] text-zinc-500">
                          {item.block_type} · {item.category}
                        </p>
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => {
                            setEditingShowId(item.id);
                            setShowType(item.block_type);
                            setShowCategory(item.category);
                            setShowEyebrow(item.eyebrow);
                            setShowTitle(item.title);
                            setShowBody(item.body);
                            setShowBadge(item.badge_meta);
                          }}
                          className="p-1.5 text-zinc-500 hover:text-white cursor-pointer"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={async () => {
                            const r = await mutateCms("home_showcase_items", "delete", {
                              id: item.id,
                            });
                            if (r) setShowcase((p) => p.filter((x) => x.id !== item.id));
                          }}
                          className="p-1.5 text-red-500 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
