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
  Trophy,
  StickyNote,
  LayoutTemplate,
  FileJson,
} from "lucide-react";
import type {
  AptitudeQuestion,
  AptitudeTest,
  AptitudeTopic,
  Collection,
  CollectionKind,
  CollectionSection,
  CoolNote,
  Difficulty,
  HomeShowcaseItem,
  ResumeTemplate,
  SiteSettings,
  WorkspaceItem,
} from "@/types/database";
import { cn } from "@/lib/utils";

interface AdminDashboardProps {
  adminEmail: string;
  initialSettings: SiteSettings;
  initialShowcase: HomeShowcaseItem[];
  initialCollections: Collection[];
  initialSections: CollectionSection[];
  initialItems: WorkspaceItem[];
  initialTopics: AptitudeTopic[];
  initialTests: AptitudeTest[];
  initialQuestions: AptitudeQuestion[];
  initialNotes: CoolNote[];
  initialResumes: ResumeTemplate[];
}

const COLLECTION_KINDS: { value: CollectionKind; label: string }[] = [
  { value: "core_subject", label: "Core Subject / Java Series" },
  { value: "dsa_sheet", label: "DSA Sheet" },
  { value: "company_dsa", label: "Company Wise DSA" },
  { value: "dsa_pattern", label: "20 DSA Patterns" },
  { value: "package_dsa", label: "Package Wise DSA" },
  { value: "sql_sheet", label: "SQL Sheet" },
  { value: "system_design_sheet", label: "System Design Sheet" },
  { value: "dsa_playlist", label: "DSA Playlist" },
  { value: "sd_playlist", label: "System Design Playlist" },
  { value: "role_wise", label: "Role Wise Q&A" },
  { value: "interview_qa", label: "Interview Questions" },
  { value: "hr_qa", label: "HR Questions" },
  { value: "cold_email", label: "Cold Email Templates" },
];

type TabKey = "collections" | "items" | "aptitude" | "resources" | "home";

export function AdminDashboard(props: AdminDashboardProps) {
  const [tab, setTab] = useState<TabKey>("items");
  const [toast, setToast] = useState<{ type: "ok" | "err"; msg: string } | null>(null);
  const [busy, setBusy] = useState(false);

  const [collections, setCollections] = useState(props.initialCollections);
  const [sections, setSections] = useState(props.initialSections);
  const [items, setItems] = useState(props.initialItems);
  const [topics, setTopics] = useState(props.initialTopics);
  const [tests, setTests] = useState(props.initialTests);
  const [questions, setQuestions] = useState(props.initialQuestions);
  const [notes, setNotes] = useState(props.initialNotes);
  const [resumes, setResumes] = useState(props.initialResumes);
  const [settings, setSettings] = useState(props.initialSettings);
  const [showcase, setShowcase] = useState(props.initialShowcase);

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
      notify("ok", "File uploaded to Supabase Storage");
      return String(json.url);
    } finally {
      setBusy(false);
    }
  }

  // --- Collections State ---
  const [colTitle, setColTitle] = useState("");
  const [colSlug, setColSlug] = useState("");
  const [colKind, setColKind] = useState<CollectionKind>("core_subject");
  const [colSubCat, setColSubCat] = useState("Java");
  const [colDesc, setColDesc] = useState("");
  const [colBadge, setColBadge] = useState("Java Series");
  const [colCover, setColCover] = useState("");

  // --- Section State ---
  const [secColId, setSecColId] = useState(collections[0]?.id ?? "");
  const [secTitle, setSecTitle] = useState("");

  // --- Item State ---
  const [itemColId, setItemColId] = useState(collections[0]?.id ?? "");
  const [itemSecId, setItemSecId] = useState("");
  const [itemTitle, setItemTitle] = useState("");
  const [itemEpisode, setItemEpisode] = useState("");
  const [itemDiff, setItemDiff] = useState<Difficulty>("Easy");
  const [itemStatement, setItemStatement] = useState("");
  const [itemAnswer, setItemAnswer] = useState("");
  const [itemCode, setItemCode] = useState("");
  const [itemLang, setItemLang] = useState("java");
  const [itemTime, setItemTime] = useState("");
  const [itemSpace, setItemSpace] = useState("");
  const [itemPracticeUrl, setItemPracticeUrl] = useState("");
  const [itemYoutubeUrl, setItemYoutubeUrl] = useState("");
  const [itemWhiteboardUrl, setItemWhiteboardUrl] = useState("");
  const [itemTags, setItemTags] = useState("");
  const [bulkJson, setBulkJson] = useState("");

  const availableSections = useMemo(
    () => sections.filter((s) => s.collection_id === itemColId),
    [sections, itemColId]
  );

  // --- Aptitude State ---
  const [topicTitle, setTopicTitle] = useState("");
  const [topicSlug, setTopicSlug] = useState("");
  const [topicCat, setTopicCat] = useState<"Technical" | "Non Technical">("Technical");
  const [testTopicId, setTestTopicId] = useState(topics[0]?.id ?? "");
  const [testTitle, setTestTitle] = useState("");
  const [testSlug, setTestSlug] = useState("");
  const [testMins, setTestMins] = useState(30);
  const [qTestId, setQTestId] = useState(tests[0]?.id ?? "");
  const [qPrompt, setQPrompt] = useState("");
  const [qOpts, setQOpts] = useState(["", "", "", ""]);
  const [qCorrectIdx, setQCorrectIdx] = useState(0);
  const [qDiff, setQDiff] = useState<"Easy" | "Medium" | "Hard">("Easy");
  const [qExp, setQExp] = useState("");

  // --- Notes & Resumes State ---
  const [noteTitle, setNoteTitle] = useState("");
  const [noteTopic, setNoteTopic] = useState("Java");
  const [noteUrl, setNoteUrl] = useState("");
  const [noteDesc, setNoteDesc] = useState("");

  const [resTitle, setResTitle] = useState("");
  const [resCat, setResCat] = useState("Java Backend / Fresher");
  const [resThumb, setResThumb] = useState("");
  const [resUrl, setResUrl] = useState("");

  // --- Home Showcase State ---
  const [showType, setShowType] = useState<"feature" | "marquee" | "faq">("marquee");
  const [showCategory, setShowCategory] = useState("Course Module");
  const [showEyebrow, setShowEyebrow] = useState("");
  const [showTitle, setShowTitle] = useState("");
  const [showBody, setShowBody] = useState("");
  const [showBadge, setShowBadge] = useState("");

  const slugify = (text: string) =>
    text
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "");

  return (
    <div className="min-h-screen bg-zinc-50 dark:bg-[#09090B] text-black dark:text-white">
      <header className="sticky top-0 z-30 border-b border-zinc-200 dark:border-zinc-900 bg-white/90 dark:bg-[#09090B]/90 backdrop-blur-md px-6 py-4">
        <div className="max-w-6xl mx-auto flex flex-wrap items-center justify-between gap-4">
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
          <span className="text-xs text-zinc-500 font-mono">
            Signed in as: {props.adminEmail}
          </span>
        </div>
      </header>

      <div className="max-w-6xl mx-auto px-4 md:px-6 py-8 space-y-6">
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

        {/* Navigation Tabs */}
        <div className="flex flex-wrap gap-2">
          {(
            [
              ["items", "Problems & Lessons", Code2],
              ["collections", "Collections & Sections", FolderKanban],
              ["aptitude", "Aptitude Arena", Trophy],
              ["resources", "Cool Notes & Resumes", StickyNote],
              ["home", "Home Page & Settings", LayoutTemplate],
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

        {/* TAB 1: PROBLEMS & LESSONS */}
        {tab === "items" && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                if (!itemColId || !itemTitle.trim()) return;
                const res = await mutateCms("items", "upsert", {
                  payload: {
                    collection_id: itemColId,
                    section_id: itemSecId || null,
                    title: itemTitle.trim(),
                    episode_label: itemEpisode.trim(),
                    difficulty: itemDiff,
                    problem_statement: itemStatement,
                    answer_markdown: itemAnswer,
                    code_snippet: itemCode,
                    code_language: itemLang || "java",
                    time_complexity: itemTime,
                    space_complexity: itemSpace,
                    practice_url: itemPracticeUrl || null,
                    youtube_url: itemYoutubeUrl || null,
                    whiteboard_image_url: itemWhiteboardUrl || null,
                    tags: itemTags
                      .split(",")
                      .map((t) => t.trim())
                      .filter(Boolean),
                    sort_order: items.length + 1,
                    is_published: true,
                  },
                });
                if (res?.data) {
                  setItems((prev) => [res.data, ...prev]);
                  setItemTitle("");
                  setItemStatement("");
                  setItemAnswer("");
                  setItemCode("");
                }
              }}
              className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 p-6 space-y-4"
            >
              <h2 className="text-base font-bold">Publish Problem / Video Lesson</h2>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <select
                  value={itemColId}
                  onChange={(e) => {
                    setItemColId(e.target.value);
                    setItemSecId("");
                  }}
                  className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-black px-3 py-2.5 text-xs"
                >
                  <option value="">Select Collection...</option>
                  {collections.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.title} ({c.kind})
                    </option>
                  ))}
                </select>

                <select
                  value={itemSecId}
                  onChange={(e) => setItemSecId(e.target.value)}
                  className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-black px-3 py-2.5 text-xs"
                >
                  <option value="">No Section (Flat List)</option>
                  {availableSections.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.title}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <input
                  type="text"
                  required
                  value={itemTitle}
                  onChange={(e) => setItemTitle(e.target.value)}
                  placeholder="Problem / Topic Title"
                  className="sm:col-span-2 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-black px-3 py-2.5 text-xs"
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
                  <option value="Easy">Easy</option>
                  <option value="Medium">Medium</option>
                  <option value="Hard">Hard</option>
                  <option value="Beginner">Beginner</option>
                </select>
                <input
                  type="text"
                  value={itemLang}
                  onChange={(e) => setItemLang(e.target.value)}
                  placeholder="java"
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
                rows={3}
                value={itemStatement}
                onChange={(e) => setItemStatement(e.target.value)}
                placeholder="Problem statement / concept summary..."
                className="w-full rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-black px-3 py-2.5 text-xs"
              />

              <textarea
                rows={3}
                value={itemAnswer}
                onChange={(e) => setItemAnswer(e.target.value)}
                placeholder="Dry run / explanation / answer notes..."
                className="w-full rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-black px-3 py-2.5 text-xs font-mono"
              />

              <textarea
                rows={5}
                value={itemCode}
                onChange={(e) => setItemCode(e.target.value)}
                placeholder="public class Main { ... }"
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
                  value={itemPracticeUrl}
                  onChange={(e) => setItemPracticeUrl(e.target.value)}
                  placeholder="Practice URL (LeetCode/GFG)"
                  className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-black px-3 py-2.5 text-xs"
                />
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <input
                  type="url"
                  value={itemWhiteboardUrl}
                  onChange={(e) => setItemWhiteboardUrl(e.target.value)}
                  placeholder="Whiteboard Image URL (or upload)"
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

              <input
                type="text"
                value={itemTags}
                onChange={(e) => setItemTags(e.target.value)}
                placeholder="Comma-separated tags (e.g., arrays, binary-search, java)"
                className="w-full rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-black px-3 py-2.5 text-xs"
              />

              <button
                type="submit"
                disabled={busy || !itemColId}
                className="w-full inline-flex items-center justify-center gap-2 py-3 rounded-xl bg-[#FF6000] text-white text-xs font-bold hover:opacity-90 disabled:opacity-50 cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>Publish Item</span>
              </button>
            </form>

            {/* Right: Bulk JSON Importer + Existing Items */}
            <div className="space-y-6">
              <div className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 p-6 space-y-3">
                <h2 className="text-base font-bold flex items-center gap-2">
                  <FileJson className="w-4 h-4 text-[#6C47FF]" />
                  <span>Quick Bulk JSON Importer</span>
                </h2>
                <p className="text-xs text-zinc-500">
                  Paste a JSON array of items to publish multiple solved problems into the
                  selected collection at once.
                </p>
                <textarea
                  rows={5}
                  value={bulkJson}
                  onChange={(e) => setBulkJson(e.target.value)}
                  placeholder={`[{"title":"Reverse Array","episode_label":"Ep 02","difficulty":"Easy","code_snippet":"...","youtube_url":"..."}]`}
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
                        section_id: itemSecId || null,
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
                        youtube_url: r.youtube_url || null,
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

              <div className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 p-6 space-y-3">
                <h3 className="text-sm font-bold">
                  Published Items ({items.length})
                </h3>
                <div className="max-h-96 overflow-y-auto divide-y divide-zinc-200 dark:divide-zinc-900">
                  {items.map((it) => (
                    <div
                      key={it.id}
                      className="py-2.5 flex items-center justify-between gap-3 text-xs"
                    >
                      <div className="min-w-0">
                        <p className="font-medium truncate">{it.title}</p>
                        <p className="text-[11px] text-zinc-500">
                          {it.difficulty} {it.episode_label ? `· ${it.episode_label}` : ""}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={async () => {
                          const res = await mutateCms("items", "delete", { id: it.id });
                          if (res) setItems((p) => p.filter((x) => x.id !== it.id));
                        }}
                        className="p-1.5 text-red-500 hover:bg-red-500/10 rounded-lg cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: COLLECTIONS & SECTIONS */}
        {tab === "collections" && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                if (!colTitle.trim()) return;
                const res = await mutateCms("collections", "upsert", {
                  payload: {
                    title: colTitle.trim(),
                    slug: colSlug.trim() || slugify(colTitle),
                    kind: colKind,
                    sub_category: colSubCat.trim(),
                    description: colDesc.trim(),
                    badge_text: colBadge.trim(),
                    cover_image_url: colCover || null,
                    sort_order: collections.length + 1,
                    is_published: true,
                  },
                });
                if (res?.data) {
                  setCollections((prev) => [...prev, res.data]);
                  if (!itemColId) setItemColId(res.data.id);
                  if (!secColId) setSecColId(res.data.id);
                  setColTitle("");
                  setColSlug("");
                  setColDesc("");
                }
              }}
              className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 p-6 space-y-4"
            >
              <h2 className="text-base font-bold">Create Collection / Sheet</h2>
              <input
                type="text"
                required
                value={colTitle}
                onChange={(e) => {
                  setColTitle(e.target.value);
                  if (!colSlug) setColSlug(slugify(e.target.value));
                }}
                placeholder="e.g., Core Java Complete Series"
                className="w-full rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-black px-3 py-2.5 text-xs"
              />
              <div className="grid grid-cols-2 gap-3">
                <input
                  type="text"
                  value={colSlug}
                  onChange={(e) => setColSlug(e.target.value)}
                  placeholder="slug (e.g., java-series)"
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
              <div className="grid grid-cols-2 gap-3">
                <input
                  type="text"
                  value={colSubCat}
                  onChange={(e) => setColSubCat(e.target.value)}
                  placeholder="Subcategory (DBMS / OS / OOPs / Java)"
                  className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-black px-3 py-2.5 text-xs"
                />
                <input
                  type="text"
                  value={colBadge}
                  onChange={(e) => setColBadge(e.target.value)}
                  placeholder="Badge text"
                  className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-black px-3 py-2.5 text-xs"
                />
              </div>
              <textarea
                rows={2}
                value={colDesc}
                onChange={(e) => setColDesc(e.target.value)}
                placeholder="Description..."
                className="w-full rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-black px-3 py-2.5 text-xs"
              />
              <div className="flex gap-2">
                <input
                  type="url"
                  value={colCover}
                  onChange={(e) => setColCover(e.target.value)}
                  placeholder="Cover image URL (optional)"
                  className="flex-1 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-black px-3 py-2.5 text-xs"
                />
                <label className="px-3 py-2.5 rounded-xl border border-zinc-200 dark:border-zinc-800 text-xs font-semibold cursor-pointer">
                  Upload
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
              <button
                type="submit"
                disabled={busy}
                className="w-full py-2.5 rounded-xl bg-[#FF6000] text-white text-xs font-bold cursor-pointer"
              >
                Save Collection
              </button>
            </form>

            <div className="space-y-6">
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  if (!secColId || !secTitle.trim()) return;
                  const res = await mutateCms("collection_sections", "upsert", {
                    payload: {
                      collection_id: secColId,
                      title: secTitle.trim(),
                      sort_order: sections.length + 1,
                    },
                  });
                  if (res?.data) {
                    setSections((prev) => [...prev, res.data]);
                    setSecTitle("");
                  }
                }}
                className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 p-6 space-y-3"
              >
                <h2 className="text-base font-bold">Add Accordion Section</h2>
                <select
                  value={secColId}
                  onChange={(e) => setSecColId(e.target.value)}
                  className="w-full rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-black px-3 py-2.5 text-xs"
                >
                  <option value="">Select Collection...</option>
                  {collections.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.title}
                    </option>
                  ))}
                </select>
                <input
                  type="text"
                  required
                  value={secTitle}
                  onChange={(e) => setSecTitle(e.target.value)}
                  placeholder="Section Title (e.g., Step 1: Loops & Pattern Printing)"
                  className="w-full rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-black px-3 py-2.5 text-xs"
                />
                <button
                  type="submit"
                  disabled={busy}
                  className="px-4 py-2 rounded-xl bg-black dark:bg-white text-white dark:text-black text-xs font-bold cursor-pointer"
                >
                  Add Section
                </button>
              </form>

              <div className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 p-6 space-y-2 max-h-80 overflow-y-auto">
                <h3 className="text-sm font-bold mb-2">
                  Collections ({collections.length})
                </h3>
                {collections.map((c) => (
                  <div
                    key={c.id}
                    className="flex items-center justify-between py-2 border-b last:border-b-0 border-zinc-200 dark:border-zinc-900 text-xs"
                  >
                    <div>
                      <p className="font-semibold">{c.title}</p>
                      <p className="text-[11px] text-zinc-500">
                        {c.kind} · /{c.slug}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={async () => {
                        const r = await mutateCms("collections", "delete", { id: c.id });
                        if (r) setCollections((p) => p.filter((x) => x.id !== c.id));
                      }}
                      className="p-1.5 text-red-500 hover:bg-red-500/10 rounded-lg cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* TAB 3: APTITUDE ARENA */}
        {tab === "aptitude" && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                const res = await mutateCms("aptitude_topics", "upsert", {
                  payload: {
                    title: topicTitle.trim(),
                    slug: topicSlug.trim() || slugify(topicTitle),
                    category: topicCat,
                    sort_order: topics.length + 1,
                    is_published: true,
                  },
                });
                if (res?.data) {
                  setTopics((p) => [...p, res.data]);
                  setTestTopicId(res.data.id);
                  setTopicTitle("");
                  setTopicSlug("");
                }
              }}
              className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 p-5 space-y-3"
            >
              <h2 className="text-sm font-bold">1. Create Aptitude Topic</h2>
              <input
                type="text"
                required
                value={topicTitle}
                onChange={(e) => setTopicTitle(e.target.value)}
                placeholder="e.g., Core Java MCQs"
                className="w-full rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-black px-3 py-2 text-xs"
              />
              <input
                type="text"
                value={topicSlug}
                onChange={(e) => setTopicSlug(e.target.value)}
                placeholder="slug (core-java)"
                className="w-full rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-black px-3 py-2 text-xs"
              />
              <select
                value={topicCat}
                onChange={(e) =>
                  setTopicCat(e.target.value as "Technical" | "Non Technical")
                }
                className="w-full rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-black px-3 py-2 text-xs"
              >
                <option value="Technical">Technical</option>
                <option value="Non Technical">Non Technical</option>
              </select>
              <button
                type="submit"
                className="w-full py-2 rounded-xl bg-[#FF6000] text-white text-xs font-bold cursor-pointer"
              >
                Create Topic
              </button>
            </form>

            <form
              onSubmit={async (e) => {
                e.preventDefault();
                if (!testTopicId) return;
                const res = await mutateCms("aptitude_tests", "upsert", {
                  payload: {
                    topic_id: testTopicId,
                    title: testTitle.trim(),
                    slug: testSlug.trim() || slugify(testTitle),
                    duration_minutes: testMins,
                    sort_order: tests.length + 1,
                    is_published: true,
                  },
                });
                if (res?.data) {
                  setTests((p) => [...p, res.data]);
                  setQTestId(res.data.id);
                  setTestTitle("");
                  setTestSlug("");
                }
              }}
              className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 p-5 space-y-3"
            >
              <h2 className="text-sm font-bold">2. Create Timed Test</h2>
              <select
                value={testTopicId}
                onChange={(e) => setTestTopicId(e.target.value)}
                className="w-full rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-black px-3 py-2 text-xs"
              >
                <option value="">Select Topic...</option>
                {topics.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.title}
                  </option>
                ))}
              </select>
              <input
                type="text"
                required
                value={testTitle}
                onChange={(e) => setTestTitle(e.target.value)}
                placeholder="Test 1"
                className="w-full rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-black px-3 py-2 text-xs"
              />
              <input
                type="number"
                value={testMins}
                onChange={(e) => setTestMins(Number(e.target.value) || 30)}
                placeholder="Minutes (30)"
                className="w-full rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-black px-3 py-2 text-xs"
              />
              <button
                type="submit"
                className="w-full py-2 rounded-xl bg-black dark:bg-white text-white dark:text-black text-xs font-bold cursor-pointer"
              >
                Create Test
              </button>
            </form>

            <form
              onSubmit={async (e) => {
                e.preventDefault();
                if (!qTestId) return;
                const marks = qDiff === "Easy" ? 1 : qDiff === "Medium" ? 2 : 3;
                const res = await mutateCms("aptitude_questions", "upsert", {
                  payload: {
                    test_id: qTestId,
                    question_number:
                      questions.filter((q) => q.test_id === qTestId).length + 1,
                    difficulty: qDiff,
                    marks,
                    prompt: qPrompt.trim(),
                    options: qOpts,
                    correct_index: qCorrectIdx,
                    explanation: qExp.trim(),
                  },
                });
                if (res?.data) {
                  setQuestions((p) => [...p, res.data]);
                  setQPrompt("");
                  setQOpts(["", "", "", ""]);
                  setQExp("");
                }
              }}
              className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 p-5 space-y-3"
            >
              <h2 className="text-sm font-bold">3. Add Test Question</h2>
              <select
                value={qTestId}
                onChange={(e) => setQTestId(e.target.value)}
                className="w-full rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-black px-3 py-2 text-xs"
              >
                <option value="">Select Test...</option>
                {tests.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.title}
                  </option>
                ))}
              </select>
              <textarea
                rows={2}
                required
                value={qPrompt}
                onChange={(e) => setQPrompt(e.target.value)}
                placeholder="Question prompt..."
                className="w-full rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-black px-3 py-2 text-xs"
              />
              {qOpts.map((opt, idx) => (
                <input
                  key={idx}
                  type="text"
                  required
                  value={opt}
                  onChange={(e) =>
                    setQOpts((prev) => prev.map((v, i) => (i === idx ? e.target.value : v)))
                  }
                  placeholder={`Option ${idx + 1}`}
                  className="w-full rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-black px-3 py-1.5 text-xs"
                />
              ))}
              <div className="grid grid-cols-2 gap-2">
                <select
                  value={qDiff}
                  onChange={(e) =>
                    setQDiff(e.target.value as "Easy" | "Medium" | "Hard")
                  }
                  className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-black px-3 py-2 text-xs"
                >
                  <option value="Easy">Easy (1M)</option>
                  <option value="Medium">Medium (2M)</option>
                  <option value="Hard">Hard (3M)</option>
                </select>
                <select
                  value={qCorrectIdx}
                  onChange={(e) => setQCorrectIdx(Number(e.target.value))}
                  className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-black px-3 py-2 text-xs"
                >
                  <option value={0}>Correct: Opt 1</option>
                  <option value={1}>Correct: Opt 2</option>
                  <option value={2}>Correct: Opt 3</option>
                  <option value={3}>Correct: Opt 4</option>
                </select>
              </div>
              <input
                type="text"
                value={qExp}
                onChange={(e) => setQExp(e.target.value)}
                placeholder="Short explanation..."
                className="w-full rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-black px-3 py-2 text-xs"
              />
              <button
                type="submit"
                className="w-full py-2 rounded-xl bg-[#6C47FF] text-white text-xs font-bold cursor-pointer"
              >
                Add Question
              </button>
            </form>
          </div>
        )}

        {/* TAB 4: COOL NOTES & RESUMES */}
        {tab === "resources" && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                const res = await mutateCms("cool_notes", "upsert", {
                  payload: {
                    title: noteTitle.trim(),
                    topic: noteTopic.trim(),
                    file_url: noteUrl.trim(),
                    preview_url: noteUrl.trim(),
                    description: noteDesc.trim(),
                    sort_order: notes.length + 1,
                    is_published: true,
                  },
                });
                if (res?.data) {
                  setNotes((p) => [res.data, ...p]);
                  setNoteTitle("");
                  setNoteUrl("");
                  setNoteDesc("");
                }
              }}
              className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 p-6 space-y-3"
            >
              <h2 className="text-base font-bold">Upload Cool Note (PDF)</h2>
              <input
                type="text"
                required
                value={noteTitle}
                onChange={(e) => setNoteTitle(e.target.value)}
                placeholder="Note Title (e.g., JVM Architecture Cheat Sheet)"
                className="w-full rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-black px-3 py-2.5 text-xs"
              />
              <input
                type="text"
                value={noteTopic}
                onChange={(e) => setNoteTopic(e.target.value)}
                placeholder="Topic (Java, DSA, SQL)"
                className="w-full rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-black px-3 py-2.5 text-xs"
              />
              <div className="flex gap-2">
                <input
                  type="url"
                  required
                  value={noteUrl}
                  onChange={(e) => setNoteUrl(e.target.value)}
                  placeholder="PDF URL (or upload PDF)"
                  className="flex-1 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-black px-3 py-2.5 text-xs"
                />
                <label className="px-3 py-2.5 rounded-xl border border-zinc-200 dark:border-zinc-800 text-xs font-semibold cursor-pointer">
                  Upload PDF
                  <input
                    type="file"
                    accept="application/pdf"
                    className="hidden"
                    onChange={async (e) => {
                      const f = e.target.files?.[0];
                      if (!f) return;
                      const u = await uploadAsset(f, "notes");
                      if (u) setNoteUrl(u);
                    }}
                  />
                </label>
              </div>
              <textarea
                rows={2}
                value={noteDesc}
                onChange={(e) => setNoteDesc(e.target.value)}
                placeholder="Description..."
                className="w-full rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-black px-3 py-2.5 text-xs"
              />
              <button
                type="submit"
                className="w-full py-2.5 rounded-xl bg-[#FF6000] text-white text-xs font-bold cursor-pointer"
              >
                Publish Note
              </button>
            </form>

            <form
              onSubmit={async (e) => {
                e.preventDefault();
                const res = await mutateCms("resume_templates", "upsert", {
                  payload: {
                    title: resTitle.trim(),
                    category: resCat.trim(),
                    thumbnail_url: resThumb.trim(),
                    file_url: resUrl.trim(),
                    sort_order: resumes.length + 1,
                    is_published: true,
                  },
                });
                if (res?.data) {
                  setResumes((p) => [res.data, ...p]);
                  setResTitle("");
                  setResThumb("");
                  setResUrl("");
                }
              }}
              className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 p-6 space-y-3"
            >
              <h2 className="text-base font-bold">Upload Resume Template</h2>
              <input
                type="text"
                required
                value={resTitle}
                onChange={(e) => setResTitle(e.target.value)}
                placeholder="Template Name (e.g., Clean SDE 1-Page)"
                className="w-full rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-black px-3 py-2.5 text-xs"
              />
              <input
                type="text"
                value={resCat}
                onChange={(e) => setResCat(e.target.value)}
                placeholder="Category"
                className="w-full rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-black px-3 py-2.5 text-xs"
              />
              <div className="flex gap-2">
                <input
                  type="url"
                  value={resThumb}
                  onChange={(e) => setResThumb(e.target.value)}
                  placeholder="Thumbnail PNG URL"
                  className="flex-1 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-black px-3 py-2.5 text-xs"
                />
                <label className="px-3 py-2.5 rounded-xl border border-zinc-200 dark:border-zinc-800 text-xs font-semibold cursor-pointer">
                  Thumb
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={async (e) => {
                      const f = e.target.files?.[0];
                      if (!f) return;
                      const u = await uploadAsset(f, "resumes");
                      if (u) setResThumb(u);
                    }}
                  />
                </label>
              </div>
              <div className="flex gap-2">
                <input
                  type="url"
                  required
                  value={resUrl}
                  onChange={(e) => setResUrl(e.target.value)}
                  placeholder="Resume PDF/DOCX URL"
                  className="flex-1 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-black px-3 py-2.5 text-xs"
                />
                <label className="px-3 py-2.5 rounded-xl border border-zinc-200 dark:border-zinc-800 text-xs font-semibold cursor-pointer">
                  File
                  <input
                    type="file"
                    accept=".pdf,.docx"
                    className="hidden"
                    onChange={async (e) => {
                      const f = e.target.files?.[0];
                      if (!f) return;
                      const u = await uploadAsset(f, "resumes");
                      if (u) setResUrl(u);
                    }}
                  />
                </label>
              </div>
              <button
                type="submit"
                className="w-full py-2.5 rounded-xl bg-black dark:bg-white text-white dark:text-black text-xs font-bold cursor-pointer"
              >
                Publish Resume Template
              </button>
            </form>
          </div>
        )}

        {/* TAB 5: HOME PAGE & SETTINGS */}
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
              <h2 className="text-base font-bold">Site Branding & Links</h2>
              <input
                type="text"
                value={settings.hero_badge_text}
                onChange={(e) =>
                  setSettings((s) => ({ ...s, hero_badge_text: e.target.value }))
                }
                placeholder="Hero top pill text"
                className="w-full rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-black px-3 py-2 text-xs"
              />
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
              <input
                type="url"
                value={settings.youtube_url}
                onChange={(e) =>
                  setSettings((s) => ({ ...s, youtube_url: e.target.value }))
                }
                placeholder="YouTube Channel URL"
                className="w-full rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-black px-3 py-2 text-xs"
              />
              <button
                type="submit"
                className="w-full py-2.5 rounded-xl bg-[#FF6000] text-white text-xs font-bold cursor-pointer"
              >
                Save Home Settings
              </button>
            </form>

            <form
              onSubmit={async (e) => {
                e.preventDefault();
                const res = await mutateCms("home_showcase_items", "upsert", {
                  payload: {
                    block_type: showType,
                    category: showCategory.trim(),
                    eyebrow: showEyebrow.trim(),
                    title: showTitle.trim(),
                    body: showBody.trim(),
                    badge_meta: showBadge.trim(),
                    row_group: showType === "marquee" ? 1 : 1,
                    sort_order: showcase.length + 1,
                    is_published: true,
                  },
                });
                if (res?.data) {
                  setShowcase((p) => [...p, res.data]);
                  setShowTitle("");
                  setShowBody("");
                }
              }}
              className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 p-6 space-y-3"
            >
              <h2 className="text-base font-bold">Add Home Marquee / FAQ / Feature</h2>
              <div className="grid grid-cols-2 gap-2">
                <select
                  value={showType}
                  onChange={(e) =>
                    setShowType(e.target.value as "feature" | "marquee" | "faq")
                  }
                  className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-black px-3 py-2 text-xs"
                >
                  <option value="marquee">Marquee Card / Student Review</option>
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
              <input
                type="text"
                required
                value={showTitle}
                onChange={(e) => setShowTitle(e.target.value)}
                placeholder="Card Title / FAQ Question"
                className="w-full rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-black px-3 py-2 text-xs"
              />
              <textarea
                rows={3}
                required
                value={showBody}
                onChange={(e) => setShowBody(e.target.value)}
                placeholder="Body / Answer..."
                className="w-full rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-black px-3 py-2 text-xs"
              />
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="text"
                  value={showEyebrow}
                  onChange={(e) => setShowEyebrow(e.target.value)}
                  placeholder="Eyebrow (optional)"
                  className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-black px-3 py-2 text-xs"
                />
                <input
                  type="text"
                  value={showBadge}
                  onChange={(e) => setShowBadge(e.target.value)}
                  placeholder="Badge (optional)"
                  className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-black px-3 py-2 text-xs"
                />
              </div>
              <button
                type="submit"
                className="w-full py-2.5 rounded-xl bg-[#6C47FF] text-white text-xs font-bold cursor-pointer"
              >
                Add to Home
              </button>
            </form>
          </div>
        )}
      </div>
    </div>
  );
}
