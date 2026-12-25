"use client";

import React, { useMemo, useState } from "react";
import { StickyNote, Search, Download, ExternalLink, X, Eye } from "lucide-react";
import type { CoolNote } from "@/types/database";

export function NotesClient({ notes }: { notes: CoolNote[] }) {
  const [query, setQuery] = useState("");
  const [topicFilter, setTopicFilter] = useState("All");
  const [activeNote, setActiveNote] = useState<CoolNote | null>(null);

  const topics = useMemo(
    () => ["All", ...Array.from(new Set(notes.map((n) => n.topic || "Java")))],
    [notes]
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return notes.filter((n) => {
      if (topicFilter !== "All" && n.topic !== topicFilter) return false;
      if (
        q &&
        !n.title.toLowerCase().includes(q) &&
        !n.description.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [notes, topicFilter, query]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl md:text-4xl font-bold tracking-tight">Cool Notes</h1>
        <p className="mt-2 text-sm text-zinc-600 dark:text-zinc-400">
          Handwritten visual notes, cheat sheets, and Baraa-style PDFs previewed right
          in your browser.
        </p>
      </div>

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          {topics.map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setTopicFilter(t)}
              className={`px-3.5 py-1.5 rounded-full text-xs border transition-colors cursor-pointer ${
                topicFilter === t
                  ? "border-black dark:border-white bg-zinc-100 dark:bg-zinc-800 font-semibold"
                  : "border-zinc-200 dark:border-zinc-800 text-zinc-500"
              }`}
            >
              {t}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="w-4 h-4 text-zinc-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search notes..."
            className="w-full pl-10 pr-4 py-2 rounded-full border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 text-xs focus:outline-none focus:border-[#6C47FF]"
          />
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-zinc-300 dark:border-zinc-800 p-10 text-center space-y-2">
          <p className="text-sm font-semibold">No notes uploaded yet</p>
          <p className="text-xs text-zinc-500">
            Upload PDF notes or Google Drive preview links from `/admin` to populate Cool
            Notes.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {filtered.map((note) => (
            <button
              key={note.id}
              type="button"
              onClick={() => setActiveNote(note)}
              className="text-left rounded-2xl border border-zinc-200 dark:border-zinc-800/90 bg-white dark:bg-zinc-950 p-5 hover:border-zinc-400 dark:hover:border-zinc-600 transition-all flex flex-col justify-between cursor-pointer"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="px-2.5 py-0.5 rounded-full bg-[#6C47FF]/15 text-[#6C47FF] text-[11px] font-semibold">
                    {note.topic}
                  </span>
                  <Eye className="w-4 h-4 text-zinc-400" />
                </div>
                <h2 className="mt-4 text-base font-bold">{note.title}</h2>
                {note.description && (
                  <p className="mt-1.5 text-xs text-zinc-500 line-clamp-2">
                    {note.description}
                  </p>
                )}
              </div>

              <div className="mt-5 pt-3 border-t border-zinc-100 dark:border-zinc-900 flex items-center justify-between text-xs text-zinc-500">
                <span className="inline-flex items-center gap-1.5">
                  <StickyNote className="w-3.5 h-3.5 text-[#FF6000]" />
                  <span>Preview PDF</span>
                </span>
                {note.published_label && <span>{note.published_label}</span>}
              </div>
            </button>
          ))}
        </div>
      )}

      {/* Modal PDF Preview matching hynts.in */}
      {activeNote && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <div className="max-w-5xl w-full h-[86vh] rounded-2xl border border-zinc-800 bg-white dark:bg-zinc-950 flex flex-col overflow-hidden shadow-2xl">
            <div className="px-5 py-4 border-b border-zinc-200 dark:border-zinc-800 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <h3 className="text-sm md:text-base font-bold truncate">
                  {activeNote.title}
                </h3>
                <p className="text-xs text-zinc-500">{activeNote.topic}</p>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <a
                  href={activeNote.file_url}
                  download
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#FF6000] text-white text-xs font-semibold"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Download</span>
                </a>
                <a
                  href={activeNote.file_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-zinc-200 dark:border-zinc-800 text-xs font-medium"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">New Tab</span>
                </a>
                <button
                  type="button"
                  onClick={() => setActiveNote(null)}
                  aria-label="Close"
                  className="p-2 rounded-lg hover:bg-zinc-100 dark:hover:bg-zinc-900 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <iframe
              src={activeNote.preview_url || activeNote.file_url}
              title={activeNote.title}
              className="flex-1 w-full bg-zinc-900"
            />
          </div>
        </div>
      )}
    </div>
  );
}
