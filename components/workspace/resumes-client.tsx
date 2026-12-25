"use client";

import React, { useState } from "react";
import { Download, Eye, FileUser, X } from "lucide-react";
import type { ResumeTemplate } from "@/types/database";

export function ResumesClient({ templates }: { templates: ResumeTemplate[] }) {
  const [previewItem, setPreviewItem] = useState<ResumeTemplate | null>(null);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl md:text-4xl font-bold tracking-tight">
          Resume Templates
        </h1>
        <p className="mt-2 text-sm text-zinc-600 dark:text-zinc-400">
          ATS-friendly engineering resume templates ready to preview and download.
        </p>
      </div>

      {templates.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-zinc-300 dark:border-zinc-800 p-10 text-center space-y-2">
          <p className="text-sm font-semibold">No resume templates uploaded yet</p>
          <p className="text-xs text-zinc-500">
            Upload resume thumbnails and template files in `/admin` under Resume
            Templates.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {templates.map((tpl) => (
            <div
              key={tpl.id}
              className="rounded-2xl border border-zinc-200 dark:border-zinc-800/90 bg-white dark:bg-zinc-950 overflow-hidden flex flex-col justify-between"
            >
              <div className="aspect-[3/4] bg-zinc-100 dark:bg-zinc-900 border-b border-zinc-200 dark:border-zinc-800 flex items-center justify-center overflow-hidden">
                {tpl.thumbnail_url ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={tpl.thumbnail_url}
                    alt={tpl.title}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <FileUser className="w-12 h-12 text-zinc-400" />
                )}
              </div>

              <div className="p-5 space-y-4">
                <div>
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-[#FF6000]">
                    {tpl.category}
                  </span>
                  <h2 className="text-base font-bold mt-1">{tpl.title}</h2>
                  {tpl.description && (
                    <p className="text-xs text-zinc-500 mt-1 line-clamp-2">
                      {tpl.description}
                    </p>
                  )}
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => setPreviewItem(tpl)}
                    className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl border border-zinc-200 dark:border-zinc-800 text-xs font-semibold hover:border-zinc-400 cursor-pointer"
                  >
                    <Eye className="w-3.5 h-3.5" />
                    <span>Preview</span>
                  </button>

                  <a
                    href={tpl.file_url}
                    download
                    className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-black dark:bg-white text-white dark:text-black text-xs font-semibold hover:opacity-90"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Download</span>
                  </a>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {previewItem && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <div className="max-w-4xl w-full h-[86vh] rounded-2xl border border-zinc-800 bg-white dark:bg-zinc-950 flex flex-col overflow-hidden shadow-2xl">
            <div className="px-5 py-4 border-b border-zinc-200 dark:border-zinc-800 flex items-center justify-between gap-3">
              <div>
                <h3 className="text-sm md:text-base font-bold">{previewItem.title}</h3>
                <p className="text-xs text-zinc-500">{previewItem.category}</p>
              </div>
              <div className="flex items-center gap-2">
                <a
                  href={previewItem.file_url}
                  download
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#FF6000] text-white text-xs font-semibold"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Download</span>
                </a>
                <button
                  type="button"
                  onClick={() => setPreviewItem(null)}
                  className="p-2 rounded-lg hover:bg-zinc-100 dark:hover:bg-zinc-900 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>
            <iframe
              src={previewItem.file_url}
              title={previewItem.title}
              className="flex-1 w-full bg-zinc-900"
            />
          </div>
        </div>
      )}
    </div>
  );
}
