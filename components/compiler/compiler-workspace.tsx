"use client";

import React, { useMemo, useRef, useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import {
  Play,
  Check,
  Star,
  ChevronLeft,
  ChevronRight,
  ListFilter,
  RotateCcw,
  Copy,
  Terminal,
  CheckSquare,
  FileText,
  BookOpen,
  StickyNote,
  ExternalLink,
  Search,
  X,
  Loader2,
  Maximize2,
  Minimize2,
  Code2,
  Image as ImageIcon,
  Zap,
  Globe,
  Cpu,
  Send,
  PanelLeftClose,
  PanelLeftOpen,
} from "lucide-react";
import { java } from "@codemirror/lang-java";
import { cpp } from "@codemirror/lang-cpp";
import { python } from "@codemirror/lang-python";
import { javascript } from "@codemirror/lang-javascript";
import { sql } from "@codemirror/lang-sql";
import { oneDark } from "@codemirror/theme-one-dark";
import { useTheme } from "@/components/providers/theme-provider";
import { YouTubeIcon } from "@/components/brand/youtube-icon";
import type { CompilerProblemSummary } from "@/lib/data/queries";
import type {
  Collection,
  CollectionSection,
  Difficulty,
  UserItemProgress,
  WorkspaceItem,
} from "@/types/database";
import { cn } from "@/lib/utils";

const CodeMirror = dynamic(() => import("@uiw/react-codemirror"), {
  ssr: false,
  loading: () => (
    <div className="h-full min-h-[260px] flex items-center justify-center text-xs text-zinc-500 font-mono">
      Loading code editor...
    </div>
  ),
});

export type CompilerLang = "java" | "cpp" | "python" | "javascript" | "sql";
export type CompilerEngine = "paiza" | "codapi" | "onecompiler";

interface CompilerWorkspaceProps {
  collections: Collection[];
  sections: CollectionSection[];
  catalog: CompilerProblemSummary[];
  initialItem: WorkspaceItem | null;
  initialCollection: Collection | null;
  initialProgress: UserItemProgress | null;
  initialMode?: "series" | "free";
}

interface ExecResult {
  status: "ok" | "compile_error" | "runtime_error" | "timeout";
  exitCode: number;
  stdout: string;
  stderr: string;
  compilerError: string;
  elapsedMs: number;
  runtimeLabel: string;
}

const LANG_OPTIONS: {
  value: CompilerLang;
  label: string;
  ocLang: string;
  ocFile: string;
}[] = [
  { value: "java", label: "Java", ocLang: "java", ocFile: "Main.java" },
  { value: "cpp", label: "C++", ocLang: "cpp", ocFile: "Main.cpp" },
  { value: "python", label: "Python 3", ocLang: "python", ocFile: "main.py" },
  { value: "javascript", label: "JavaScript", ocLang: "javascript", ocFile: "index.js" },
  { value: "sql", label: "SQL", ocLang: "sqlite", ocFile: "query.sql" },
];

const ENGINE_OPTIONS: {
  value: CompilerEngine;
  label: string;
  badge: string;
  hint: string;
}[] = [
  {
    value: "paiza",
    label: "Fast Cloud",
    badge: "~1.5s + stdin",
    hint: "Paiza container engine: compiles Java/C++/Python/JS/SQL in ~1-2s with full custom input (stdin).",
  },
  {
    value: "onecompiler",
    label: "OneCompiler",
    badge: "Iframe",
    hint: "Embedded OneCompiler IDE directly in CodeWithSpecter with interactive terminal, multiple files & auto-complete.",
  },
  {
    value: "codapi",
    label: "Turbo Engine",
    badge: "<1s JS/Py",
    hint: "Runs JavaScript locally in your browser (<5ms) + Codapi instant sandboxes for Python, SQLite, C++, and Java.",
  },
];

const DIFF_PILL: Record<Difficulty, string> = {
  Easy: "bg-emerald-500/15 text-emerald-500 border-emerald-500/30",
  Beginner: "bg-emerald-500/15 text-emerald-500 border-emerald-500/30",
  Medium: "bg-amber-500/15 text-amber-500 border-amber-500/30",
  Hard: "bg-red-500/15 text-red-500 border-red-500/30",
};

function getDefaultStarter(lang: CompilerLang, item: WorkspaceItem | null): string {
  const titleComment = item ? item.title : "CodeWithSpecter Free Coding Playground";

  if (lang === "sql") {
    return `-- ${titleComment}\n-- Demo tables: employees, departments\nSELECT emp_name, department, salary\nFROM employees\nORDER BY salary DESC;\n`;
  }
  if (lang === "python") {
    return `# ${titleComment}\nimport sys\n\ndef solve():\n    data = sys.stdin.read().strip()\n    print("Output:", data or "Hello CodeWithSpecter!")\n\nif __name__ == "__main__":\n    solve()\n`;
  }
  if (lang === "cpp") {
    return `// ${titleComment}\n#include <bits/stdc++.h>\nusing namespace std;\n\nint main() {\n    ios::sync_with_stdio(false);\n    cin.tie(nullptr);\n    cout << "CodeWithSpecter C++ Ready!" << endl;\n    return 0;\n}\n`;
  }
  if (lang === "javascript") {
    return `// ${titleComment}\nconsole.log("CodeWithSpecter JS Ready!");\n`;
  }
  if (item?.code_snippet && item.code_language?.toLowerCase() === "java") {
    return item.code_snippet;
  }
  return `// ${titleComment}\nimport java.util.*;\n\npublic class Main {\n    public static void main(String[] args) {\n        Scanner sc = new Scanner(System.in);\n        System.out.println("CodeWithSpecter Java Ready!");\n    }\n}\n`;
}

function detectInitialLang(
  item: WorkspaceItem | null,
  col: Collection | null
): CompilerLang {
  if (col?.kind === "sql_sheet" || item?.code_language?.toLowerCase() === "sql") {
    return "sql";
  }
  const raw = (item?.code_language || "java").toLowerCase();
  if (raw === "cpp" || raw === "c++") return "cpp";
  if (raw === "python" || raw === "py") return "python";
  if (raw === "javascript" || raw === "js") return "javascript";
  return "java";
}

function draftStorageKey(itemId: string | null, lang: CompilerLang) {
  return `cws_yt_compiler_${itemId || "free"}_${lang}`;
}

async function executeBrowserJavascript(userCode: string): Promise<ExecResult> {
  const t0 = performance.now();
  return new Promise((resolve) => {
    const workerSrc = `
      const logs = [];
      const fmt = (a) => {
        if (typeof a === 'string') return a;
        try { return JSON.stringify(a); } catch { return String(a); }
      };
      console.log = (...args) => logs.push(args.map(fmt).join(' '));
      console.info = (...args) => logs.push(args.map(fmt).join(' '));
      console.warn = (...args) => logs.push('[warn] ' + args.map(fmt).join(' '));
      console.error = (...args) => logs.push('[error] ' + args.map(fmt).join(' '));
      try {
        const fn = new Function(${JSON.stringify(userCode)});
        const res = fn();
        if (res !== undefined) logs.push(fmt(res));
        self.postMessage({ ok: true, stdout: logs.join('\\n'), stderr: '' });
      } catch (e) {
        self.postMessage({ ok: false, stdout: logs.join('\\n'), stderr: e && e.stack ? String(e.stack) : String(e) });
      }
    `;
    const blob = new Blob([workerSrc], { type: "application/javascript" });
    const url = URL.createObjectURL(blob);
    const worker = new Worker(url);

    const timer = window.setTimeout(() => {
      worker.terminate();
      URL.revokeObjectURL(url);
      resolve({
        status: "timeout",
        exitCode: 1,
        stdout: "",
        stderr: "Browser JS execution timed out (>2s). Check for infinite loops.",
        compilerError: "",
        elapsedMs: Math.round(performance.now() - t0),
        runtimeLabel: "Browser Instant JS Worker",
      });
    }, 2000);

    worker.onmessage = (ev) => {
      window.clearTimeout(timer);
      worker.terminate();
      URL.revokeObjectURL(url);
      const { ok, stdout, stderr } = ev.data as {
        ok: boolean;
        stdout: string;
        stderr: string;
      };
      resolve({
        status: ok ? "ok" : "runtime_error",
        exitCode: ok ? 0 : 1,
        stdout,
        stderr,
        compilerError: "",
        elapsedMs: Math.max(1, Math.round(performance.now() - t0)),
        runtimeLabel: "Browser Instant JS Worker",
      });
    };
  });
}

export function CompilerWorkspace({
  collections,
  sections,
  catalog,
  initialItem,
  initialCollection,
  initialProgress,
  initialMode = "series",
}: CompilerWorkspaceProps) {
  const { theme } = useTheme();
  const oneCompilerIframeRef = useRef<HTMLIFrameElement | null>(null);

  const [mode, setMode] = useState<"series" | "free">(initialMode);
  const [engine, setEngine] = useState<CompilerEngine>("paiza");
  const [activeItem, setActiveItem] = useState<WorkspaceItem | null>(
    initialMode === "series" ? initialItem : null
  );
  const [activeCol, setActiveCol] = useState<Collection | null>(
    initialCollection ?? collections[0] ?? null
  );
  const [progress, setProgress] = useState<UserItemProgress | null>(initialProgress);

  const initLang = detectInitialLang(
    initialMode === "series" ? initialItem : null,
    initialCollection
  );
  const [lang, setLang] = useState<CompilerLang>(initLang);
  const [code, setCode] = useState<string>(() => {
    const startItem = initialMode === "series" ? initialItem : null;
    if (typeof window !== "undefined") {
      const saved = window.localStorage.getItem(
        draftStorageKey(startItem?.id ?? null, initLang)
      );
      if (saved) return saved;
    }
    return getDefaultStarter(initLang, startItem);
  });
  const [stdin, setStdin] = useState<string>("");

  const [leftTab, setLeftTab] = useState<"description" | "solution" | "notes">(
    "description"
  );
  const [consoleTab, setConsoleTab] = useState<"testcase" | "output">("testcase");
  const [running, setRunning] = useState(false);
  const [execResult, setExecResult] = useState<ExecResult | null>(null);
  const [savingProgress, setSavingProgress] = useState(false);
  const [noteDraft, setNoteDraft] = useState<string>(initialProgress?.personal_note ?? "");
  const [copied, setCopied] = useState(false);
  const [hideLeftInFree, setHideLeftInFree] = useState(initialMode === "free");
  const [fullscreenEditor, setFullscreenEditor] = useState(false);
  const [lightboxUrl, setLightboxUrl] = useState<string | null>(null);

  /* Problem / Module Picker Drawer */
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [pickerColId, setPickerColId] = useState<string>(
    initialCollection?.id ?? collections[0]?.id ?? "ALL"
  );
  const [pickerSecId, setPickerSecId] = useState<string>("ALL");
  const [pickerSearch, setPickerSearch] = useState("");
  const [loadingItem, setLoadingItem] = useState(false);

  const sectionMap = useMemo(() => {
    const map = new Map<string, CollectionSection>();
    for (const s of sections) map.set(s.id, s);
    return map;
  }, [sections]);

  const langMeta = useMemo(
    () => LANG_OPTIONS.find((l) => l.value === lang) ?? LANG_OPTIONS[0],
    [lang]
  );

  const langExtension = useMemo(() => {
    switch (lang) {
      case "cpp":
        return [cpp()];
      case "python":
        return [python()];
      case "javascript":
        return [javascript()];
      case "sql":
        return [sql()];
      default:
        return [java()];
    }
  }, [lang]);

  const currentSeriesItems = useMemo(() => {
    if (!activeCol) return catalog;
    return catalog.filter((i) => i.collection_id === activeCol.id);
  }, [catalog, activeCol]);

  const currentIdx = useMemo(() => {
    if (!activeItem) return -1;
    return currentSeriesItems.findIndex((i) => i.id === activeItem.id);
  }, [currentSeriesItems, activeItem]);

  const drawerSections = useMemo(() => {
    if (pickerColId === "ALL") return sections;
    return sections.filter((s) => s.collection_id === pickerColId);
  }, [sections, pickerColId]);

  const drawerFilteredItems = useMemo(() => {
    const q = pickerSearch.trim().toLowerCase();
    return catalog.filter((it) => {
      if (pickerColId !== "ALL" && it.collection_id !== pickerColId) return false;
      if (pickerSecId !== "ALL" && it.section_id !== pickerSecId) return false;
      if (q) {
        const secName = it.section_id ? sectionMap.get(it.section_id)?.title || "" : "";
        const hit =
          it.title.toLowerCase().includes(q) ||
          it.episode_label.toLowerCase().includes(q) ||
          secName.toLowerCase().includes(q) ||
          it.tags.some((t) => t.toLowerCase().includes(q));
        if (!hit) return false;
      }
      return true;
    });
  }, [catalog, pickerColId, pickerSecId, pickerSearch, sectionMap]);

  const pushCodeToOneCompiler = (nextCode: string, nextLangMeta = langMeta) => {
    if (!oneCompilerIframeRef.current?.contentWindow) return;
    oneCompilerIframeRef.current.contentWindow.postMessage(
      {
        eventType: "populateCode",
        language: nextLangMeta.ocLang,
        files: [{ name: nextLangMeta.ocFile, content: nextCode }],
      },
      "*"
    );
  };

  const triggerOneCompilerRun = () => {
    if (!oneCompilerIframeRef.current?.contentWindow) return;
    oneCompilerIframeRef.current.contentWindow.postMessage(
      { eventType: "triggerRun" },
      "*"
    );
  };

  const loadCodeWithDraft = (
    targetLang: CompilerLang,
    targetItem: WorkspaceItem | null
  ) => {
    setLang(targetLang);
    let nextCode = getDefaultStarter(targetLang, targetItem);
    if (typeof window !== "undefined") {
      const saved = window.localStorage.getItem(
        draftStorageKey(targetItem?.id ?? null, targetLang)
      );
      if (saved) nextCode = saved;
    }
    setCode(nextCode);
    const meta = LANG_OPTIONS.find((l) => l.value === targetLang) ?? LANG_OPTIONS[0];
    if (engine === "onecompiler") {
      window.setTimeout(() => pushCodeToOneCompiler(nextCode, meta), 350);
    }
  };

  const handleCodeChange = (val: string) => {
    setCode(val);
    if (typeof window !== "undefined") {
      window.localStorage.setItem(draftStorageKey(activeItem?.id ?? null, lang), val);
    }
  };

  const handleLanguageChange = (nextLang: CompilerLang) => {
    loadCodeWithDraft(nextLang, activeItem);
  };

  const handleSelectProblem = async (itemId: string | null) => {
    setDrawerOpen(false);
    setExecResult(null);

    if (!itemId) {
      setMode("free");
      setHideLeftInFree(true);
      setActiveItem(null);
      setProgress(null);
      setNoteDraft("");
      setLeftTab("description");
      loadCodeWithDraft(lang, null);
      if (typeof window !== "undefined") {
        window.history.replaceState(null, "", "/preparation/compiler?mode=free");
      }
      return;
    }

    setMode("series");
    setHideLeftInFree(false);
    setLoadingItem(true);
    try {
      const res = await fetch(`/api/items/${itemId}`);
      if (!res.ok) return;
      const json = await res.json();
      const loadedItem = (json.item as WorkspaceItem) ?? null;
      const loadedCol = (json.collection as Collection | null) ?? null;
      const loadedProg = (json.progress as UserItemProgress | null) ?? null;

      setActiveItem(loadedItem);
      if (loadedCol) setActiveCol(loadedCol);
      setProgress(loadedProg);
      setNoteDraft(loadedProg?.personal_note ?? "");
      setLeftTab("description");

      const nextLang = detectInitialLang(loadedItem, loadedCol);
      loadCodeWithDraft(nextLang, loadedItem);

      if (typeof window !== "undefined") {
        window.history.replaceState(null, "", `/preparation/compiler?item=${itemId}`);
      }
    } finally {
      setLoadingItem(false);
    }
  };

  const handleSwitchMode = (target: "series" | "free") => {
    if (target === "free") {
      handleSelectProblem(null);
    } else if (catalog[0]?.id) {
      handleSelectProblem(catalog[0].id);
    } else {
      setMode("series");
      setHideLeftInFree(false);
    }
  };

  const handleRunCode = async () => {
    if (engine === "onecompiler") {
      triggerOneCompilerRun();
      return;
    }
    if (!code.trim() || running) return;
    setRunning(true);
    setConsoleTab("output");

    try {
      if (engine === "codapi" && lang === "javascript") {
        const instant = await executeBrowserJavascript(code);
        setExecResult(instant);
        return;
      }

      const res = await fetch("/api/compile", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ engine, language: lang, code, stdin }),
      });
      const data = await res.json();
      if (!res.ok) {
        setExecResult({
          status: "runtime_error",
          exitCode: res.status,
          stdout: "",
          stderr: data.error || "Failed to execute code",
          compilerError: "",
          elapsedMs: 0,
          runtimeLabel: engine === "codapi" ? "Turbo (Codapi)" : "Fast Cloud (Paiza)",
        });
      } else {
        setExecResult(data as ExecResult);
      }
    } catch (err) {
      setExecResult({
        status: "runtime_error",
        exitCode: 1,
        stdout: "",
        stderr: err instanceof Error ? err.message : "Network error while executing",
        compilerError: "",
        elapsedMs: 0,
        runtimeLabel: engine === "codapi" ? "Turbo (Codapi)" : "Fast Cloud (Paiza)",
      });
    } finally {
      setRunning(false);
    }
  };

  const updateProgress = async (patch: {
    isCompleted?: boolean;
    isBookmarked?: boolean;
    personalNote?: string;
  }) => {
    if (!activeItem) return;
    setSavingProgress(true);
    const optimistic: UserItemProgress = {
      item_id: activeItem.id,
      is_completed: patch.isCompleted ?? progress?.is_completed ?? false,
      is_bookmarked: patch.isBookmarked ?? progress?.is_bookmarked ?? false,
      personal_note: patch.personalNote ?? progress?.personal_note ?? "",
      completed_at:
        (patch.isCompleted ?? progress?.is_completed)
          ? progress?.completed_at ?? new Date().toISOString()
          : null,
    };
    setProgress(optimistic);

    await fetch("/api/progress", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ itemId: activeItem.id, ...patch }),
    }).catch(() => {});
    setSavingProgress(false);
  };

  const handleResetCode = () => {
    const starter = getDefaultStarter(lang, activeItem);
    setCode(starter);
    if (typeof window !== "undefined") {
      window.localStorage.setItem(draftStorageKey(activeItem?.id ?? null, lang), starter);
    }
    if (engine === "onecompiler") {
      pushCodeToOneCompiler(starter);
    }
  };

  const handleLoadSolutionToEditor = () => {
    if (!activeItem?.code_snippet) return;
    const solLang = detectInitialLang(activeItem, activeCol);
    setLang(solLang);
    setCode(activeItem.code_snippet);
    if (typeof window !== "undefined") {
      window.localStorage.setItem(
        draftStorageKey(activeItem.id, solLang),
        activeItem.code_snippet
      );
    }
    if (engine === "onecompiler") {
      const meta = LANG_OPTIONS.find((l) => l.value === solLang) ?? LANG_OPTIONS[0];
      pushCodeToOneCompiler(activeItem.code_snippet, meta);
    }
  };

  const handleCopyCode = async () => {
    await navigator.clipboard.writeText(code);
    setCopied(true);
    setTimeout(() => setCopied(false), 1400);
  };

  const handleEditorKeyDown = (e: React.KeyboardEvent) => {
    if ((e.ctrlKey || e.metaKey) && e.key === "Enter") {
      e.preventDefault();
      handleRunCode();
    }
  };

  const activeSection = activeItem?.section_id
    ? sectionMap.get(activeItem.section_id)
    : undefined;

  const showLeftPane =
    !fullscreenEditor && !(mode === "free" && hideLeftInFree);

  const oneCompilerSrc = `https://onecompiler.com/embed/${langMeta.ocLang}?theme=${
    theme === "dark" ? "dark" : "light"
  }&hideTitle=true&listenToEvents=true&codeChangeEvent=true&hideNew=true`;

  return (
    <div className="space-y-2.5">
      {/* TOP IDE TOOLBAR */}
      <div className="rounded-xl border border-zinc-200 dark:border-zinc-800/90 bg-white dark:bg-[#141418] px-3 py-2 flex flex-wrap items-center justify-between gap-2.5 shadow-xs">
        {/* Left: Workspace Mode (YouTube Series vs Free Compiler) + Module Picker */}
        <div className="flex flex-wrap items-center gap-1.5 min-w-0">
          <div className="inline-flex rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-100 dark:bg-zinc-900 p-0.5">
            <button
              type="button"
              onClick={() => handleSwitchMode("series")}
              className={cn(
                "px-2.5 py-1 rounded-md text-xs font-semibold transition-colors cursor-pointer",
                mode === "series"
                  ? "bg-white dark:bg-[#1C1C22] text-black dark:text-white shadow-xs"
                  : "text-zinc-500 hover:text-black dark:hover:text-white"
              )}
            >
              YouTube Series
            </button>
            <button
              type="button"
              onClick={() => handleSwitchMode("free")}
              className={cn(
                "px-2.5 py-1 rounded-md text-xs font-semibold transition-colors cursor-pointer",
                mode === "free"
                  ? "bg-[#FF6000] text-white shadow-xs"
                  : "text-zinc-500 hover:text-black dark:hover:text-white"
              )}
            >
              Free Compiler
            </button>
          </div>

          {mode === "series" ? (
            <>
              <button
                type="button"
                onClick={() => setDrawerOpen(true)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-zinc-100 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 text-xs font-semibold hover:border-zinc-400 dark:hover:border-zinc-600 transition-colors cursor-pointer"
              >
                <ListFilter className="w-3.5 h-3.5 text-[#FF6000]" />
                <span className="max-w-[165px] truncate">
                  {activeItem
                    ? `${activeItem.episode_label || "Modules"} · ${activeCol?.title || "Series"}`
                    : "Select YouTube Lesson"}
                </span>
              </button>

              {activeItem && (
                <div className="inline-flex items-center border border-zinc-200 dark:border-zinc-800 rounded-lg overflow-hidden">
                  <button
                    type="button"
                    disabled={currentIdx <= 0 || loadingItem}
                    onClick={() =>
                      currentIdx > 0 &&
                      handleSelectProblem(currentSeriesItems[currentIdx - 1].id)
                    }
                    aria-label="Previous lesson"
                    className="p-1.5 hover:bg-zinc-100 dark:hover:bg-zinc-900 disabled:opacity-35 cursor-pointer"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  <span className="h-4 w-px bg-zinc-200 dark:bg-zinc-800" />
                  <button
                    type="button"
                    disabled={
                      currentIdx < 0 ||
                      currentIdx >= currentSeriesItems.length - 1 ||
                      loadingItem
                    }
                    onClick={() =>
                      currentIdx >= 0 &&
                      currentIdx < currentSeriesItems.length - 1 &&
                      handleSelectProblem(currentSeriesItems[currentIdx + 1].id)
                    }
                    aria-label="Next lesson"
                    className="p-1.5 hover:bg-zinc-100 dark:hover:bg-zinc-900 disabled:opacity-35 cursor-pointer"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              )}
            </>
          ) : (
            <button
              type="button"
              onClick={() => setHideLeftInFree((v) => !v)}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-zinc-200 dark:border-zinc-800 text-xs text-zinc-600 dark:text-zinc-300 hover:border-zinc-400 cursor-pointer"
            >
              {hideLeftInFree ? (
                <>
                  <PanelLeftOpen className="w-3.5 h-3.5 text-[#FF6000]" />
                  <span>Quick Templates</span>
                </>
              ) : (
                <>
                  <PanelLeftClose className="w-3.5 h-3.5" />
                  <span>Full Editor</span>
                </>
              )}
            </button>
          )}
        </div>

        {/* Center: 3 Fast Compiler Engine Switcher */}
        <div className="flex flex-wrap items-center gap-1.5">
          <div className="inline-flex items-center rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-100/80 dark:bg-zinc-900 p-0.5">
            {ENGINE_OPTIONS.map((opt) => {
              const Icon =
                opt.value === "onecompiler"
                  ? Globe
                  : opt.value === "codapi"
                    ? Zap
                    : Cpu;
              return (
                <button
                  key={opt.value}
                  type="button"
                  title={opt.hint}
                  onClick={() => setEngine(opt.value)}
                  className={cn(
                    "inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[11px] font-semibold transition-colors cursor-pointer",
                    engine === opt.value
                      ? "bg-white dark:bg-[#1C1C22] text-black dark:text-white shadow-xs"
                      : "text-zinc-500 hover:text-black dark:hover:text-white"
                  )}
                >
                  <Icon
                    className={cn(
                      "w-3 h-3",
                      engine === opt.value &&
                        (opt.value === "onecompiler"
                          ? "text-[#FF6000]"
                          : opt.value === "codapi"
                            ? "text-amber-400"
                            : "text-emerald-400")
                    )}
                  />
                  <span>{opt.label}</span>
                  <span className="hidden xl:inline text-[10px] font-normal text-zinc-400">
                    ({opt.badge})
                  </span>
                </button>
              );
            })}
          </div>

          {engine === "onecompiler" ? (
            <button
              type="button"
              onClick={() => pushCodeToOneCompiler(code)}
              title="Push current lesson / starter code into OneCompiler"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#6C47FF] text-white text-xs font-semibold hover:opacity-90 cursor-pointer"
            >
              <Send className="w-3.5 h-3.5" />
              <span>Sync Code</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={handleRunCode}
              disabled={running}
              className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-lg bg-zinc-900 dark:bg-zinc-800 text-white text-xs font-semibold hover:bg-zinc-800 dark:hover:bg-zinc-700 disabled:opacity-60 transition-colors cursor-pointer"
            >
              {running ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin text-[#FF6000]" />
              ) : (
                <Play className="w-3.5 h-3.5 text-emerald-400 fill-emerald-400" />
              )}
              <span>{running ? "Running..." : "Run"}</span>
            </button>
          )}

          {mode === "series" && activeItem && (
            <button
              type="button"
              disabled={savingProgress}
              onClick={() =>
                updateProgress({ isCompleted: !progress?.is_completed })
              }
              className={cn(
                "inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer",
                progress?.is_completed
                  ? "bg-emerald-600/20 text-emerald-400 border border-emerald-500/40"
                  : "bg-emerald-600 hover:bg-emerald-500 text-white"
              )}
            >
              <Check className="w-3.5 h-3.5" />
              <span>{progress?.is_completed ? "Solved" : "Mark Solved"}</span>
            </button>
          )}
        </div>

        {/* Right Utilities */}
        <div className="flex items-center gap-1.5">
          {mode === "series" && activeItem && (
            <button
              type="button"
              onClick={() =>
                updateProgress({ isBookmarked: !progress?.is_bookmarked })
              }
              aria-label="Bookmark lesson"
              className="p-1.5 rounded-lg border border-zinc-200 dark:border-zinc-800 hover:bg-zinc-100 dark:hover:bg-zinc-900 cursor-pointer"
            >
              <Star
                className={cn(
                  "w-4 h-4",
                  progress?.is_bookmarked
                    ? "fill-amber-400 text-amber-400"
                    : "text-zinc-400"
                )}
              />
            </button>
          )}

          <button
            type="button"
            onClick={() => setFullscreenEditor((p) => !p)}
            aria-label="Toggle editor fullscreen"
            className="hidden lg:inline-flex p-1.5 rounded-lg border border-zinc-200 dark:border-zinc-800 text-zinc-500 hover:text-black dark:hover:text-white cursor-pointer"
          >
            {fullscreenEditor ? (
              <Minimize2 className="w-4 h-4" />
            ) : (
              <Maximize2 className="w-4 h-4" />
            )}
          </button>
        </div>
      </div>

      {/* MAIN SPLIT-PANE WORKSPACE */}
      <div
        className={cn(
          "grid grid-cols-1 gap-3",
          !showLeftPane
            ? "lg:grid-cols-1 lg:h-[calc(100vh-146px)] lg:min-h-[600px]"
            : "lg:grid-cols-12 lg:h-[calc(100vh-146px)] lg:min-h-[600px]"
        )}
      >
        {/* LEFT PANE: YOUTUBE SERIES NOTES / TUTORIAL / SOLUTION OR FREE TEMPLATES */}
        {showLeftPane && (
          <section className="lg:col-span-5 rounded-xl border border-zinc-200 dark:border-zinc-800/90 bg-white dark:bg-[#141418] flex flex-col overflow-hidden min-h-[340px]">
            <div className="bg-zinc-100/80 dark:bg-[#1B1B20] border-b border-zinc-200 dark:border-zinc-800 px-3 py-2 flex items-center gap-1 shrink-0 overflow-x-auto">
              <button
                type="button"
                onClick={() => setLeftTab("description")}
                className={cn(
                  "inline-flex items-center gap-1.5 px-3 py-1 rounded-md text-xs font-medium transition-colors cursor-pointer shrink-0",
                  leftTab === "description"
                    ? "bg-white dark:bg-[#141418] text-black dark:text-white shadow-xs font-semibold"
                    : "text-zinc-500 hover:text-black dark:hover:text-white"
                )}
              >
                <FileText className="w-3.5 h-3.5 text-sky-500" />
                <span>{mode === "series" ? "Notes & Topic" : "Templates"}</span>
              </button>

              {mode === "series" && activeItem && (
                <>
                  <button
                    type="button"
                    onClick={() => setLeftTab("solution")}
                    className={cn(
                      "inline-flex items-center gap-1.5 px-3 py-1 rounded-md text-xs font-medium transition-colors cursor-pointer shrink-0",
                      leftTab === "solution"
                        ? "bg-white dark:bg-[#141418] text-black dark:text-white shadow-xs font-semibold"
                        : "text-zinc-500 hover:text-black dark:hover:text-white"
                    )}
                  >
                    <BookOpen className="w-3.5 h-3.5 text-amber-500" />
                    <span>Solution &amp; Code</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setLeftTab("notes")}
                    className={cn(
                      "inline-flex items-center gap-1.5 px-3 py-1 rounded-md text-xs font-medium transition-colors cursor-pointer shrink-0",
                      leftTab === "notes"
                        ? "bg-white dark:bg-[#141418] text-black dark:text-white shadow-xs font-semibold"
                        : "text-zinc-500 hover:text-black dark:hover:text-white"
                    )}
                  >
                    <StickyNote className="w-3.5 h-3.5 text-[#6C47FF]" />
                    <span>My Notes</span>
                  </button>
                </>
              )}
            </div>

            <div className="flex-1 overflow-y-auto p-5 space-y-4">
              {loadingItem ? (
                <div className="py-12 flex items-center justify-center gap-2 text-xs text-zinc-500">
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Loading series item...</span>
                </div>
              ) : mode === "free" || !activeItem ? (
                <div className="space-y-4">
                  <div>
                    <h2 className="text-lg font-bold tracking-tight">
                      Free Coding Playground
                    </h2>
                    <p className="mt-1.5 text-xs sm:text-sm text-zinc-600 dark:text-zinc-400 leading-relaxed">
                      Run any unknown problem or experiment freely. Switch between{" "}
                      <strong>Fast Cloud (~1.5s)</strong>,{" "}
                      <strong>OneCompiler Embed</strong>, or{" "}
                      <strong>Turbo (Browser JS / Codapi)</strong> in the toolbar above.
                    </p>
                  </div>

                  {collections.length > 0 && (
                    <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-[#0E0E12] p-3.5 space-y-2">
                      <p className="text-xs font-semibold">Practice from YouTube Series?</p>
                      <button
                        type="button"
                        onClick={() => handleSwitchMode("series")}
                        className="px-3 py-1.5 rounded-lg bg-[#FF6000] text-white text-xs font-semibold cursor-pointer"
                      >
                        Open {collections[0].title}
                      </button>
                    </div>
                  )}

                  <div className="space-y-2">
                    <p className="text-xs font-semibold uppercase tracking-wider text-zinc-500">
                      Language Quick Starters
                    </p>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {LANG_OPTIONS.map((opt) => (
                        <button
                          key={opt.value}
                          type="button"
                          onClick={() => handleLanguageChange(opt.value)}
                          className={cn(
                            "text-left px-3.5 py-2.5 rounded-xl border text-xs font-medium transition-colors cursor-pointer",
                            lang === opt.value
                              ? "border-[#FF6000] bg-[#FF6000]/10 text-[#FF6000]"
                              : "border-zinc-200 dark:border-zinc-800 hover:border-zinc-400"
                          )}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              ) : leftTab === "description" ? (
                <>
                  <div className="space-y-2.5">
                    <div className="flex flex-wrap items-center gap-2 text-[11px] font-semibold text-[#FF6000]">
                      <span>{activeCol?.title || "YouTube Series"}</span>
                      {activeSection && (
                        <>
                          <span>/</span>
                          <span className="text-zinc-500 dark:text-zinc-300">
                            {activeSection.title}
                          </span>
                        </>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      {activeItem.episode_label && (
                        <span className="px-2 py-0.5 rounded-md bg-[#6C47FF]/15 text-[#6C47FF] text-xs font-bold">
                          {activeItem.episode_label}
                        </span>
                      )}
                      <h2 className="text-xl font-bold tracking-tight">
                        {activeItem.title}
                      </h2>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      <span
                        className={cn(
                          "px-2.5 py-0.5 rounded-full border font-semibold",
                          DIFF_PILL[activeItem.difficulty]
                        )}
                      >
                        {activeItem.difficulty}
                      </span>
                      {activeItem.tags.map((t) => (
                        <span
                          key={t}
                          className="px-2.5 py-0.5 rounded-full bg-zinc-100 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 text-zinc-600 dark:text-zinc-300"
                        >
                          {t}
                        </span>
                      ))}
                    </div>
                  </div>

                  {activeItem.problem_statement && (
                    <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-[#0E0E12] p-4 text-sm text-zinc-800 dark:text-zinc-200 leading-relaxed whitespace-pre-wrap">
                      {activeItem.problem_statement}
                    </div>
                  )}

                  {activeItem.answer_markdown && (
                    <div className="space-y-2">
                      <p className="text-[11px] font-semibold uppercase tracking-wider text-zinc-500">
                        Module Notes &amp; Walkthrough
                      </p>
                      <div className="text-xs sm:text-sm text-zinc-700 dark:text-zinc-300 leading-relaxed whitespace-pre-wrap">
                        {activeItem.answer_markdown}
                      </div>
                    </div>
                  )}

                  {activeItem.code_snippet && (
                    <div className="pt-1">
                      <button
                        type="button"
                        onClick={handleLoadSolutionToEditor}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#6C47FF] text-white text-xs font-semibold hover:opacity-90 cursor-pointer"
                      >
                        <Code2 className="w-3.5 h-3.5" />
                        <span>
                          {engine === "onecompiler"
                            ? "Load Example into OneCompiler"
                            : "Load Starter / Example Code"}
                        </span>
                      </button>
                    </div>
                  )}

                  {(activeItem.time_complexity || activeItem.space_complexity) && (
                    <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-[#0E0E12] p-3.5 space-y-1.5 text-xs">
                      <p className="font-semibold text-zinc-500 uppercase tracking-wider text-[11px]">
                        Complexity
                      </p>
                      <div className="flex flex-wrap gap-3 font-mono">
                        {activeItem.time_complexity && (
                          <span>Time: {activeItem.time_complexity}</span>
                        )}
                        {activeItem.space_complexity && (
                          <span>Space: {activeItem.space_complexity}</span>
                        )}
                      </div>
                    </div>
                  )}

                  <div className="flex flex-wrap items-center gap-2 pt-2">
                    {activeItem.youtube_url && (
                      <a
                        href={activeItem.youtube_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-red-500/10 text-red-500 text-xs font-semibold hover:bg-red-500/20"
                      >
                        <YouTubeIcon className="w-4 h-4" />
                        <span>Watch YouTube Lesson</span>
                      </a>
                    )}
                    {activeItem.practice_url && (
                      <a
                        href={activeItem.practice_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-zinc-200 dark:border-zinc-800 text-xs text-zinc-600 dark:text-zinc-300 hover:border-zinc-400"
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                        <span>{activeItem.practice_platform || "External Practice"}</span>
                      </a>
                    )}
                  </div>
                </>
              ) : leftTab === "solution" ? (
                <div className="space-y-4">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-sm font-bold">Reference Solution &amp; Notes</h3>
                    {activeItem.code_snippet && (
                      <button
                        type="button"
                        onClick={handleLoadSolutionToEditor}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#6C47FF] text-white text-xs font-semibold hover:opacity-90 cursor-pointer"
                      >
                        <Code2 className="w-3.5 h-3.5" />
                        <span>Load into Compiler</span>
                      </button>
                    )}
                  </div>

                  {activeItem.code_snippet && (
                    <pre className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-950 text-zinc-100 p-4 overflow-x-auto font-mono text-xs leading-relaxed">
                      <code>{activeItem.code_snippet}</code>
                    </pre>
                  )}

                  {activeItem.whiteboard_image_url && (
                    <button
                      type="button"
                      onClick={() => setLightboxUrl(activeItem.whiteboard_image_url)}
                      className="inline-flex items-center gap-2 px-3 py-2 rounded-xl border border-zinc-200 dark:border-zinc-800 text-xs font-medium hover:border-[#6C47FF] cursor-pointer"
                    >
                      <ImageIcon className="w-4 h-4 text-[#6C47FF]" />
                      <span>Open Baraa Whiteboard Diagram</span>
                    </button>
                  )}
                </div>
              ) : (
                <div className="space-y-3">
                  <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-500">
                    My Revision Note
                  </label>
                  <textarea
                    rows={8}
                    value={noteDraft}
                    onChange={(e) => setNoteDraft(e.target.value)}
                    placeholder="Write edge cases, dry run thoughts, or complexity reminders..."
                    className="w-full rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-[#0E0E12] p-3.5 text-xs focus:outline-none focus:border-[#6C47FF]"
                  />
                  <button
                    type="button"
                    disabled={savingProgress}
                    onClick={() => updateProgress({ personalNote: noteDraft })}
                    className="px-4 py-2 rounded-xl bg-[#FF6000] text-white text-xs font-bold hover:opacity-90 cursor-pointer"
                  >
                    {savingProgress ? "Saving..." : "Save Revision Note"}
                  </button>
                </div>
              )}
            </div>
          </section>
        )}

        {/* RIGHT PANE: EITHER ONECOMPILER IFRAME OR FAST CUSTOM CODEMIRROR + CONSOLE */}
        <section
          className={cn(
            "flex flex-col gap-3 min-h-[560px]",
            !showLeftPane ? "lg:col-span-12 lg:h-full" : "lg:col-span-7 lg:h-full"
          )}
        >
          {engine === "onecompiler" ? (
            <div className="flex-1 rounded-xl border border-zinc-200 dark:border-zinc-800/90 bg-white dark:bg-[#141418] flex flex-col overflow-hidden min-h-[560px]">
              <div className="bg-zinc-100/80 dark:bg-[#1B1B20] border-b border-zinc-200 dark:border-zinc-800 px-3 py-2 flex flex-wrap items-center justify-between gap-2 shrink-0">
                <div className="flex items-center gap-2">
                  <Globe className="w-4 h-4 text-[#FF6000]" />
                  <select
                    aria-label="Select OneCompiler language"
                    value={lang}
                    onChange={(e) => handleLanguageChange(e.target.value as CompilerLang)}
                    className="px-2.5 py-1 rounded-md border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-[#141418] text-xs font-semibold focus:outline-none cursor-pointer"
                  >
                    {LANG_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                  <span className="text-[11px] text-zinc-500 hidden sm:inline">
                    OneCompiler Live Container (Click &quot;Sync Code&quot; above to push lesson code)
                  </span>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => pushCodeToOneCompiler(code)}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-zinc-300 dark:border-zinc-700 text-xs font-medium hover:border-[#6C47FF] cursor-pointer"
                  >
                    <Send className="w-3 h-3 text-[#6C47FF]" />
                    <span>Load Starter</span>
                  </button>
                  <Link
                    href="/admin"
                    className="hidden sm:inline text-[11px] text-zinc-500 hover:text-black dark:hover:text-white"
                  >
                    Admin CMS
                  </Link>
                </div>
              </div>

              <iframe
                ref={oneCompilerIframeRef}
                title="OneCompiler Embedded IDE"
                src={oneCompilerSrc}
                onLoad={() => {
                  window.setTimeout(() => pushCodeToOneCompiler(code), 400);
                }}
                className="w-full flex-1 border-0 min-h-[500px] bg-[#1e1e1e]"
                allow="clipboard-read; clipboard-write"
              />
            </div>
          ) : (
            <>
              {/* CODE EDITOR CARD */}
              <div
                onKeyDown={handleEditorKeyDown}
                className="flex-[1.35] min-h-[300px] rounded-xl border border-zinc-200 dark:border-zinc-800/90 bg-white dark:bg-[#141418] flex flex-col overflow-hidden"
              >
                <div className="bg-zinc-100/80 dark:bg-[#1B1B20] border-b border-zinc-200 dark:border-zinc-800 px-3 py-2 flex flex-wrap items-center justify-between gap-2 shrink-0">
                  <div className="flex items-center gap-2">
                    <Code2 className="w-4 h-4 text-emerald-500" />
                    <select
                      aria-label="Select programming language"
                      value={lang}
                      onChange={(e) => handleLanguageChange(e.target.value as CompilerLang)}
                      className="px-2.5 py-1 rounded-md border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-[#141418] text-xs font-semibold focus:outline-none cursor-pointer"
                    >
                      {LANG_OPTIONS.map((opt) => (
                        <option key={opt.value} value={opt.value}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                    <span className="hidden sm:inline text-[11px] text-zinc-400">
                      {engine === "codapi" && lang === "javascript"
                        ? "Instant Browser JS (<5ms)"
                        : engine === "codapi"
                          ? "Codapi Sandbox"
                          : "Paiza Fast Cloud (~1-2s)"}
                    </span>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={handleResetCode}
                      title="Reset starter code"
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs text-zinc-500 hover:text-black dark:hover:text-white hover:bg-zinc-200/60 dark:hover:bg-zinc-800 cursor-pointer"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      <span className="hidden sm:inline">Reset</span>
                    </button>
                    <button
                      type="button"
                      onClick={handleCopyCode}
                      title="Copy editor code"
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs text-zinc-500 hover:text-black dark:hover:text-white hover:bg-zinc-200/60 dark:hover:bg-zinc-800 cursor-pointer"
                    >
                      {copied ? (
                        <>
                          <Check className="w-3.5 h-3.5 text-emerald-500" />
                          <span className="text-emerald-500">Copied</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3.5 h-3.5" />
                          <span className="hidden sm:inline">Copy</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>

                <div className="flex-1 overflow-auto text-sm">
                  <CodeMirror
                    value={code}
                    height="100%"
                    theme={theme === "dark" ? oneDark : "light"}
                    extensions={langExtension}
                    onChange={handleCodeChange}
                    basicSetup={{
                      lineNumbers: true,
                      foldGutter: true,
                      autocompletion: true,
                      bracketMatching: true,
                      indentOnInput: true,
                    }}
                    className="h-full [&_.cm-editor]:h-full [&_.cm-scroller]:font-mono [&_.cm-scroller]:text-[13px]"
                  />
                </div>
              </div>

              {/* TESTCASE / OUTPUT CONSOLE CARD */}
              <div className="flex-[0.85] min-h-[200px] rounded-xl border border-zinc-200 dark:border-zinc-800/90 bg-white dark:bg-[#141418] flex flex-col overflow-hidden">
                <div className="bg-zinc-100/80 dark:bg-[#1B1B20] border-b border-zinc-200 dark:border-zinc-800 px-3 py-2 flex items-center justify-between gap-2 shrink-0">
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => setConsoleTab("testcase")}
                      className={cn(
                        "inline-flex items-center gap-1.5 px-3 py-1 rounded-md text-xs font-medium transition-colors cursor-pointer",
                        consoleTab === "testcase"
                          ? "bg-white dark:bg-[#141418] text-black dark:text-white shadow-xs font-semibold"
                          : "text-zinc-500 hover:text-black dark:hover:text-white"
                      )}
                    >
                      <CheckSquare className="w-3.5 h-3.5 text-emerald-500" />
                      <span>Testcase (Input)</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setConsoleTab("output")}
                      className={cn(
                        "inline-flex items-center gap-1.5 px-3 py-1 rounded-md text-xs font-medium transition-colors cursor-pointer",
                        consoleTab === "output"
                          ? "bg-white dark:bg-[#141418] text-black dark:text-white shadow-xs font-semibold"
                          : "text-zinc-500 hover:text-black dark:hover:text-white"
                      )}
                    >
                      <Terminal className="w-3.5 h-3.5 text-amber-500" />
                      <span>Test Result</span>
                      {execResult && (
                        <span
                          className={cn(
                            "w-2 h-2 rounded-full",
                            execResult.status === "ok" ? "bg-emerald-500" : "bg-red-500"
                          )}
                        />
                      )}
                    </button>
                  </div>

                  <span className="hidden sm:inline text-[11px] text-zinc-400 font-mono">
                    Ctrl + Enter to Run
                  </span>
                </div>

                <div className="flex-1 overflow-y-auto p-3.5">
                  {consoleTab === "testcase" ? (
                    <div className="h-full flex flex-col gap-2">
                      <label className="text-[11px] uppercase tracking-wider font-semibold text-zinc-500">
                        Standard Input (stdin)
                        {engine === "codapi" && (
                          <span className="ml-2 text-amber-500 normal-case font-normal">
                            (Use Fast Cloud or OneCompiler if your code reads Scanner/input)
                          </span>
                        )}
                      </label>
                      <textarea
                        value={stdin}
                        onChange={(e) => setStdin(e.target.value)}
                        placeholder="Enter custom input passed to Scanner / cin / input()..."
                        className="flex-1 min-h-[110px] w-full rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-[#0E0E12] p-3 font-mono text-xs focus:outline-none focus:border-[#6C47FF]"
                      />
                    </div>
                  ) : running ? (
                    <div className="h-full flex items-center justify-center gap-2 text-xs text-zinc-400 font-mono">
                      <Loader2 className="w-4 h-4 animate-spin text-[#FF6000]" />
                      <span>Running on {engine === "codapi" ? "Turbo Engine" : "Fast Cloud"}...</span>
                    </div>
                  ) : !execResult ? (
                    <div className="h-full flex items-center justify-center text-xs text-zinc-500">
                      Click Run (or press Ctrl+Enter) to see your output here.
                    </div>
                  ) : (
                    <div className="space-y-3 font-mono text-xs">
                      <div className="flex flex-wrap items-center gap-3">
                        <span
                          className={cn(
                            "px-2.5 py-0.5 rounded-full text-xs font-sans font-semibold border",
                            execResult.status === "ok"
                              ? "bg-emerald-500/15 text-emerald-500 border-emerald-500/30"
                              : "bg-red-500/15 text-red-500 border-red-500/30"
                          )}
                        >
                          {execResult.status === "ok"
                            ? "Executed Cleanly (Exit 0)"
                            : execResult.status === "compile_error"
                              ? "Compilation Error"
                              : execResult.status === "timeout"
                                ? "Time Limit Exceeded"
                                : `Runtime Error (Exit ${execResult.exitCode})`}
                        </span>
                        <span className="text-[11px] text-zinc-400">
                          {execResult.runtimeLabel} · {execResult.elapsedMs} ms
                        </span>
                      </div>

                      {execResult.compilerError && (
                        <div className="rounded-lg border border-red-500/30 bg-red-500/10 p-3 text-red-400 whitespace-pre-wrap">
                          {execResult.compilerError}
                        </div>
                      )}

                      {execResult.stdout && (
                        <div>
                          <p className="text-[11px] text-zinc-500 mb-1">STDOUT</p>
                          <pre className="rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-[#0E0E12] p-3 text-zinc-800 dark:text-zinc-100 whitespace-pre-wrap overflow-x-auto">
                            {execResult.stdout}
                          </pre>
                        </div>
                      )}

                      {execResult.stderr && (
                        <div>
                          <p className="text-[11px] text-red-400 mb-1">STDERR</p>
                          <pre className="rounded-lg border border-red-500/30 bg-red-500/10 p-3 text-red-400 whitespace-pre-wrap overflow-x-auto">
                            {execResult.stderr}
                          </pre>
                        </div>
                      )}

                      {!execResult.stdout &&
                        !execResult.stderr &&
                        !execResult.compilerError && (
                          <p className="text-zinc-500">(No stdout produced)</p>
                        )}
                    </div>
                  )}
                </div>
              </div>
            </>
          )}
        </section>
      </div>

      {/* YOUTUBE SERIES LESSON & MODULE PICKER DRAWER */}
      {drawerOpen && (
        <div role="dialog" aria-modal="true" className="fixed inset-0 z-50 flex">
          <div
            onClick={() => setDrawerOpen(false)}
            className="fixed inset-0 bg-black/65 backdrop-blur-xs"
          />
          <div className="relative z-10 w-full max-w-md h-full bg-white dark:bg-[#131316] border-r border-zinc-200 dark:border-zinc-800 flex flex-col">
            <div className="px-4 py-3.5 border-b border-zinc-200 dark:border-zinc-800 flex items-center justify-between">
              <h3 className="text-sm font-bold">
                YouTube Series Modules ({catalog.length})
              </h3>
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                aria-label="Close module drawer"
                className="p-1.5 rounded-lg hover:bg-zinc-100 dark:hover:bg-zinc-800 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-3 border-b border-zinc-200 dark:border-zinc-800 space-y-2.5">
              <button
                type="button"
                onClick={() => handleSelectProblem(null)}
                className="w-full text-left px-3 py-2 rounded-lg border border-dashed border-zinc-300 dark:border-zinc-700 text-xs font-semibold hover:border-[#FF6000] text-[#FF6000] cursor-pointer"
              >
                + Switch to Free Coding Playground (Any Unknown Code)
              </button>

              <div className="grid grid-cols-2 gap-2">
                <select
                  value={pickerColId}
                  onChange={(e) => {
                    setPickerColId(e.target.value);
                    setPickerSecId("ALL");
                  }}
                  className="rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-black px-2.5 py-2 text-xs"
                >
                  <option value="ALL">All YouTube Series</option>
                  {collections.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.title}
                    </option>
                  ))}
                </select>
                <select
                  value={pickerSecId}
                  onChange={(e) => setPickerSecId(e.target.value)}
                  className="rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-black px-2.5 py-2 text-xs"
                >
                  <option value="ALL">All Modules</option>
                  {drawerSections.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.title}
                    </option>
                  ))}
                </select>
              </div>

              <div className="relative">
                <Search className="w-3.5 h-3.5 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={pickerSearch}
                  onChange={(e) => setPickerSearch(e.target.value)}
                  placeholder="Search module lessons or topics..."
                  className="w-full pl-8 pr-3 py-2 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-black text-xs focus:outline-none focus:border-[#6C47FF]"
                />
              </div>
            </div>

            <div className="flex-1 overflow-y-auto divide-y divide-zinc-200 dark:divide-zinc-900">
              {drawerFilteredItems.length === 0 ? (
                <div className="p-6 text-center text-xs text-zinc-500">
                  No YouTube Series lessons created yet. Add one from Admin CMS or use Free Compiler!
                </div>
              ) : (
                drawerFilteredItems.map((it) => {
                  const sec = it.section_id ? sectionMap.get(it.section_id) : undefined;
                  return (
                    <button
                      key={it.id}
                      type="button"
                      onClick={() => handleSelectProblem(it.id)}
                      className={cn(
                        "w-full px-4 py-3 text-left hover:bg-zinc-50 dark:hover:bg-zinc-900/50 flex items-center justify-between gap-3 cursor-pointer",
                        activeItem?.id === it.id && "bg-zinc-100 dark:bg-zinc-900 font-semibold"
                      )}
                    >
                      <div className="min-w-0">
                        <p className="text-xs truncate">
                          {it.episode_label ? `${it.episode_label} · ` : ""}
                          {it.title}
                        </p>
                        {sec && (
                          <p className="text-[10px] text-zinc-400 truncate mt-0.5">
                            {sec.title}
                          </p>
                        )}
                      </div>
                      <span
                        className={cn(
                          "px-2 py-0.5 rounded-full border text-[10px] shrink-0",
                          DIFF_PILL[it.difficulty]
                        )}
                      >
                        {it.difficulty}
                      </span>
                    </button>
                  );
                })
              )}
            </div>
          </div>
        </div>
      )}

      {/* Whiteboard Lightbox */}
      {lightboxUrl && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4"
        >
          <div className="relative max-w-5xl w-full rounded-2xl bg-white p-3">
            <button
              type="button"
              onClick={() => setLightboxUrl(null)}
              aria-label="Close diagram"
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
