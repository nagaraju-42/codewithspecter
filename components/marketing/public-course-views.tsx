import React from "react";
import Link from "next/link";
import { ArrowRight, ChevronRight, LockKeyhole } from "lucide-react";
import { MarketingHeader } from "./marketing-header";
import { MarketingFooter } from "./marketing-footer";
import type {
  CollectionSection,
  SiteSettings,
  WorkspaceItem,
} from "@/types/database";

export function JsonLdScript({ data }: { data: Record<string, unknown> }) {
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(data) }}
    />
  );
}

export function PublicPageShell({
  settings,
  breadcrumbs,
  children,
}: {
  settings: SiteSettings;
  breadcrumbs: { name: string; href: string }[];
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-screen flex flex-col bg-white dark:bg-black text-black dark:text-white">
      <MarketingHeader user={null} settings={settings} />
      <main className="flex-1 pt-28 md:pt-36 pb-20 px-6 max-w-6xl w-full mx-auto">
        <nav
          aria-label="Breadcrumb"
          className="flex flex-wrap items-center gap-1.5 text-xs text-zinc-500 dark:text-zinc-400 mb-6 font-lexend"
        >
          {breadcrumbs.map((bc, idx) => (
            <React.Fragment key={bc.href}>
              {idx > 0 && <ChevronRight className="w-3.5 h-3.5 text-zinc-400" />}
              {idx === breadcrumbs.length - 1 ? (
                <span className="text-zinc-900 dark:text-zinc-200 font-medium">
                  {bc.name}
                </span>
              ) : (
                <Link
                  href={bc.href}
                  className="hover:text-[#6C47FF] transition-colors"
                >
                  {bc.name}
                </Link>
              )}
            </React.Fragment>
          ))}
        </nav>
        {children}
      </main>
      <MarketingFooter settings={settings} />
    </div>
  );
}

function difficultyBadgeClass(diff: WorkspaceItem["difficulty"]) {
  if (diff === "Easy" || diff === "Beginner") {
    return "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20";
  }
  if (diff === "Medium") {
    return "bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20";
  }
  return "bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-500/20";
}

export function PublicTopicList({
  sections,
  items,
  workspaceHref,
}: {
  sections: CollectionSection[];
  items: WorkspaceItem[];
  workspaceHref: string;
}) {
  const secMap = new Map<string, WorkspaceItem[]>();
  const directItems: WorkspaceItem[] = [];

  for (const item of items) {
    if (item.section_id) {
      const bucket = secMap.get(item.section_id);
      if (bucket) bucket.push(item);
      else secMap.set(item.section_id, [item]);
    } else {
      directItems.push(item);
    }
  }

  const orderedSections = sections.filter(
    (s) => (secMap.get(s.id)?.length ?? 0) > 0
  );

  const renderRow = (item: WorkspaceItem, idx: number) => (
    <div
      key={item.id}
      className="flex items-center justify-between gap-4 px-4 py-3 text-sm border-b last:border-b-0 border-zinc-200/80 dark:border-zinc-800/80"
    >
      <div className="min-w-0 flex items-center gap-3">
        <span className="text-xs font-mono text-zinc-400 w-7 shrink-0">
          {String(idx + 1).padStart(2, "0")}
        </span>
        {item.episode_label && (
          <span className="hidden sm:inline-flex px-2 py-0.5 rounded-md text-[11px] font-mono bg-[#6C47FF]/10 text-[#6C47FF] shrink-0">
            {item.episode_label}
          </span>
        )}
        <span className="font-medium truncate">{item.title}</span>
      </div>
      <div className="flex items-center gap-2.5 shrink-0">
        {item.practice_platform && (
          <span className="hidden md:inline-block text-xs text-zinc-500">
            {item.practice_platform}
          </span>
        )}
        <span
          className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold border ${difficultyBadgeClass(
            item.difficulty
          )}`}
        >
          {item.difficulty}
        </span>
      </div>
    </div>
  );

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-[#6C47FF]/25 bg-[#6C47FF]/5 dark:bg-[#6C47FF]/10 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <p className="text-sm font-semibold flex items-center gap-2">
            <LockKeyhole className="w-4 h-4 text-[#6C47FF]" />
            <span>Interactive Checkboxes, Notes &amp; Practice Links</span>
          </p>
          <p className="text-xs text-zinc-600 dark:text-zinc-400">
            Sign in free with Google to track solved problems, save bookmarks,
            and open direct Drive Notes &amp; practice links.
          </p>
        </div>
        <Link
          href={workspaceHref}
          className="inline-flex items-center justify-center gap-2 rounded-full px-5 py-2.5 text-xs font-bold bg-black text-white dark:bg-white dark:text-black shrink-0 hover:scale-[1.02] transition-transform"
        >
          <span>Open Full Sheet</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </Link>
      </div>

      {orderedSections.length > 0 ? (
        <div className="space-y-5">
          {orderedSections.map((sec) => {
            const secItems = secMap.get(sec.id) ?? [];
            return (
              <section
                key={sec.id}
                className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 overflow-hidden"
              >
                <div className="px-5 py-3.5 bg-zinc-50 dark:bg-zinc-900/60 border-b border-zinc-200 dark:border-zinc-800 flex items-center justify-between gap-4">
                  <h2 className="font-lexend font-bold text-sm md:text-base">
                    {sec.title}
                  </h2>
                  <span className="text-xs font-mono text-zinc-500">
                    {secItems.length} problems
                  </span>
                </div>
                <div>{secItems.map((it, idx) => renderRow(it, idx))}</div>
              </section>
            );
          })}
        </div>
      ) : (
        <section className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 overflow-hidden">
          {directItems.map((it, idx) => renderRow(it, idx))}
        </section>
      )}
    </div>
  );
}
