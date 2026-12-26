"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  ChevronDown,
  Zap,
  FileCode2,
  Sparkles,
} from "lucide-react";
import type { HomeShowcaseItem, SiteSettings } from "@/types/database";
import { cn } from "@/lib/utils";

interface HomeLandingProps {
  settings: SiteSettings;
  features: HomeShowcaseItem[];
  marquee: HomeShowcaseItem[];
  faqs: HomeShowcaseItem[];
}

function FeatureMiniPreview({ meta }: { meta: string }) {
  if (meta === "code-vault") {
    return (
      <div className="mt-8 rounded-t-2xl border border-b-0 border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-[#0A0A0C] p-4 text-xs space-y-2 overflow-hidden">
        <div className="flex items-center justify-between px-3 py-2 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950">
          <span className="font-medium truncate">Arrays · Two Sum &amp; Kadane&apos;s Algorithm</span>
          <span className="text-[11px] text-emerald-500 font-semibold shrink-0">Easy</span>
        </div>
        <div className="flex items-center justify-between px-3 py-2 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950">
          <span className="font-medium truncate">Trees &amp; Graphs · Step-by-Step Track</span>
          <span className="text-[11px] text-amber-500 font-semibold shrink-0">Medium</span>
        </div>
      </div>
    );
  }

  if (meta === "package") {
    return (
      <div className="mt-8 rounded-t-2xl border border-b-0 border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-[#0A0A0C] p-4 text-xs space-y-2">
        <div className="flex items-center justify-between px-3 py-2 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950">
          <span className="font-medium">Foundation &amp; Product Track</span>
          <span className="text-[11px] text-[#FF6000] font-semibold">Tiered</span>
        </div>
        <div className="flex items-center justify-between px-3 py-2 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950">
          <span className="font-medium">Easy · Medium · Hard</span>
          <span className="text-[11px] text-emerald-500 font-semibold">Filter</span>
        </div>
      </div>
    );
  }

  if (meta === "sql") {
    return (
      <div className="mt-8 rounded-t-2xl border border-b-0 border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-[#0A0A0C] p-4 font-mono text-xs overflow-hidden">
        <div className="flex items-center justify-between border-b border-zinc-200 dark:border-zinc-800 pb-2.5 mb-3">
          <span className="text-zinc-500">SQL Sheet · Window Functions</span>
          <span className="px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-500 text-[10px] font-sans font-semibold">
            Medium
          </span>
        </div>
        <pre className="text-zinc-700 dark:text-zinc-300 leading-relaxed overflow-hidden">
          {`SELECT dept_id, emp_name,\n  DENSE_RANK() OVER (PARTITION BY dept_id ORDER BY salary DESC)\nFROM employees;`}
        </pre>
      </div>
    );
  }

  if (meta === "patterns") {
    return (
      <div className="mt-8 rounded-t-2xl border border-b-0 border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-[#0A0A0C] p-4 text-xs space-y-2">
        <div className="flex items-center justify-between px-3 py-2 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950">
          <span className="font-medium">20 Essential DSA Patterns</span>
          <span className="text-[11px] text-emerald-500 font-semibold">Track</span>
        </div>
        <div className="flex items-center justify-between px-3 py-2 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950">
          <span className="font-medium">Package Wise DSA Tiers</span>
          <span className="text-[11px] text-[#FF6000] font-semibold">Filter</span>
        </div>
      </div>
    );
  }

  return (
    <div className="mt-8 rounded-t-2xl border border-b-0 border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-[#0A0A0C] p-4 text-xs space-y-2">
      <div className="flex items-center justify-between px-3 py-2 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950">
        <span className="font-medium">Sliding Window & Two Pointers</span>
        <span className="text-[11px] text-emerald-500 font-semibold">Track</span>
      </div>
      <div className="flex items-center justify-between px-3 py-2 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950">
        <span className="font-medium">Package Wise &amp; SQL Sheets</span>
        <span className="text-[11px] text-zinc-500">Filter</span>
      </div>
    </div>
  );
}

export function HomeLanding({ settings, features, marquee, faqs }: HomeLandingProps) {
  const faqCategories = useMemo(() => {
    const unique = Array.from(new Set(faqs.map((f) => f.category || "General")));
    return unique.length > 0 ? unique : ["Features & Functionality"];
  }, [faqs]);

  const [activeCategory, setActiveCategory] = useState<string>(faqCategories[0]);
  const [openFaqId, setOpenFaqId] = useState<string | null>(faqs[0]?.id ?? null);

  const visibleFaqs = useMemo(
    () => faqs.filter((f) => (f.category || "General") === activeCategory),
    [faqs, activeCategory]
  );

  const row1 = marquee.filter((m) => m.row_group !== 2);
  const row2 = marquee.filter((m) => m.row_group === 2);
  const safeRow1 = row1.length > 0 ? row1 : marquee;
  const safeRow2 = row2.length > 0 ? row2 : safeRow1;

  return (
    <main className="relative overflow-hidden bg-white dark:bg-black">
      {/* 1. ORBITAL HERO SECTION */}
      <section className="relative pt-32 pb-24 md:pt-44 md:pb-32 px-6 overflow-hidden">
        {/* Subtle concentric orbital rings */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 flex items-center justify-center overflow-hidden"
        >
          <div className="w-[460px] h-[460px] md:w-[680px] md:h-[680px] rounded-full border border-zinc-200/70 dark:border-zinc-900 absolute" />
          <div className="w-[740px] h-[740px] md:w-[1040px] md:h-[1040px] rounded-full border border-zinc-200/50 dark:border-zinc-900/70 absolute" />
          <div className="w-[1020px] h-[1020px] md:w-[1380px] md:h-[1380px] rounded-full border border-zinc-200/30 dark:border-zinc-900/40 absolute" />
          <div className="w-[520px] h-[280px] rounded-full bg-[#6C47FF]/10 blur-[120px] absolute -top-12" />
        </div>

        {/* Floating Tech Badges */}
        <div aria-hidden="true" className="pointer-events-none max-w-6xl mx-auto relative">
          <div className="hidden md:flex float-badge-1 absolute -top-8 left-12 items-center gap-2 px-3 py-1.5 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white/90 dark:bg-zinc-950/90 shadow-md text-xs font-mono font-semibold">
            <span className="text-[#FF6000]">☕</span> Java 21
          </div>
          <div className="hidden md:flex float-badge-2 absolute top-6 right-16 items-center gap-2 px-3 py-1.5 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white/90 dark:bg-zinc-950/90 shadow-md text-xs font-mono font-semibold">
            <FileCode2 className="w-3.5 h-3.5 text-[#6C47FF]" /> DSA
          </div>
          <div className="hidden md:flex float-badge-3 absolute top-44 left-2 items-center gap-2 px-3 py-1.5 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white/90 dark:bg-zinc-950/90 shadow-md text-xs font-mono font-semibold">
            <span className="text-emerald-500">●</span> SQL
          </div>
          <div className="hidden md:flex float-badge-1 absolute top-48 right-4 items-center gap-2 px-3 py-1.5 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white/90 dark:bg-zinc-950/90 shadow-md text-xs font-mono font-semibold">
            <span className="text-sky-500">{`{}`}</span> OOP
          </div>
        </div>

        <div className="relative z-10 max-w-4xl mx-auto text-center">
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full border border-zinc-200 dark:border-zinc-800 bg-white/80 dark:bg-zinc-900/70 backdrop-blur-sm text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-7 shadow-sm">
            <Sparkles className="w-3.5 h-3.5 text-[#6C47FF]" />
            <span>{settings.hero_badge_text}</span>
          </div>

          <h1 className="font-lexend font-bold text-4xl sm:text-5xl md:text-6xl tracking-tight leading-[1.12] text-black dark:text-white">
            {settings.hero_title_before}{" "}
            <span className="bg-gradient-to-r from-[#6C47FF] to-fuchsia-500 bg-clip-text text-transparent">
              {settings.hero_title_highlight}
            </span>
            <br />
            {settings.hero_title_after}
          </h1>

          <p className="mt-6 max-w-2xl mx-auto text-sm sm:text-base md:text-lg text-zinc-600 dark:text-zinc-400 leading-relaxed">
            {settings.hero_subtitle}
          </p>

          <div className="mt-9 flex flex-col sm:flex-row items-center justify-center gap-4">
            <Link
              href="/preparation"
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2.5 rounded-full px-8 py-4 font-bold font-lexend text-sm bg-black dark:bg-white text-white dark:text-black border border-black dark:border-white shadow-[0_8px_30px_rgba(108,71,255,0.22)] hover:scale-[1.02] transition-transform"
            >
              <span>{settings.primary_cta_label}</span>
              <ArrowRight className="w-4 h-4" />
            </Link>

            <Link
              href="/preparation/dsa-sheets"
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2.5 rounded-full px-6 py-4 font-semibold font-lexend text-sm bg-white/85 dark:bg-zinc-900/85 border border-gray-200 dark:border-zinc-800 hover:border-orange-500/60 transition-colors"
            >
              <FileCode2 className="w-4 h-4 text-[#FF6000]" />
              <span>{settings.secondary_cta_label}</span>
            </Link>
          </div>
        </div>
      </section>

      {/* 2. FEATURE BENTO SHOWCASE */}
      <section className="py-16 md:py-24 px-6 max-w-6xl mx-auto">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 items-end mb-14">
          <div>
            <Zap className="w-7 h-7 text-[#FF6000] mb-4" />
            <h2 className="text-3xl sm:text-4xl md:text-5xl font-bold leading-tight tracking-tight">
              <span className="text-zinc-400 dark:text-zinc-500 block">
                Your Organized
              </span>
              <span className="text-black dark:text-white block">
                Workspace Starts Here
              </span>
            </h2>
          </div>
          <p className="text-sm md:text-base text-zinc-600 dark:text-zinc-400 leading-relaxed max-w-lg md:justify-self-end">
            Skip scattered browser tabs, lost GitHub gists, and messy bookmarks.
            CodeWithSpecter brings every solved Java problem, DSA sheet, coding
            pattern, and SQL query into one clean workspace.
          </p>
        </div>

        <div className="border-t border-zinc-200 dark:border-zinc-800/80 grid grid-cols-1 md:grid-cols-2">
          {features.map((feat) => (
            <div
              key={feat.id}
              className="pt-10 px-6 md:pt-14 md:px-10 border-b border-zinc-200 dark:border-zinc-800/80 md:odd:border-r hover:bg-zinc-50/50 dark:hover:bg-zinc-900/20 transition-colors flex flex-col justify-between"
            >
              <div>
                <h3 className="text-xs font-bold tracking-wider uppercase text-[#FF6000]">
                  {feat.eyebrow}
                </h3>
                <h4 className="text-xl md:text-2xl font-bold mt-2 text-black dark:text-white">
                  {feat.title}
                </h4>
                <p className="text-sm text-zinc-600 dark:text-zinc-400 mt-2.5 leading-relaxed max-w-md">
                  {feat.body}
                </p>
              </div>
              <FeatureMiniPreview meta={feat.badge_meta} />
            </div>
          ))}
        </div>

        <p className="mt-8 text-center text-xs tracking-wide text-zinc-500 flex items-center justify-center gap-2">
          <span className="inline-block w-1.5 h-1.5 rounded-full bg-[#FF6000]" />
          <span>More modules added as the Java series progresses...</span>
        </p>
      </section>

      {/* 3. DUAL-ROW INFINITE MARQUEE */}
      {settings.show_marquee && safeRow1.length > 0 && (
        <section className="py-16 md:py-24 overflow-hidden">
          <div className="max-w-6xl mx-auto px-6 text-center mb-12">
            <h2 className="text-3xl md:text-4xl font-bold tracking-tight">
              {settings.marquee_heading}
            </h2>
            <p className="mt-3 text-sm text-zinc-500 dark:text-zinc-400">
              Modules and practice workflows updated directly from your course hub.
            </p>
          </div>

          <div className="marquee-wrapper relative space-y-5">
            <div className="pointer-events-none absolute inset-y-0 left-0 w-16 md:w-32 bg-gradient-to-r from-white dark:from-black to-transparent z-10" />
            <div className="pointer-events-none absolute inset-y-0 right-0 w-16 md:w-32 bg-gradient-to-l from-white dark:from-black to-transparent z-10" />

            <div className="animate-marquee-left gap-5">
              {[...safeRow1, ...safeRow1].map((card, idx) => (
                <div
                  key={`r1-${card.id}-${idx}`}
                  className="w-[320px] md:w-[370px] shrink-0 rounded-2xl border border-zinc-200 dark:border-zinc-800/90 bg-white dark:bg-zinc-950 p-6 flex flex-col justify-between shadow-sm"
                >
                  <div>
                    <span className="text-[11px] font-bold uppercase tracking-wider text-[#FF6000]">
                      {card.eyebrow || card.category}
                    </span>
                    <h3 className="text-base font-bold mt-2 text-black dark:text-white">
                      {card.title}
                    </h3>
                    <p className="text-xs md:text-sm text-zinc-600 dark:text-zinc-400 mt-2 leading-relaxed">
                      {card.body}
                    </p>
                  </div>
                  <div className="mt-5 pt-3 border-t border-zinc-100 dark:border-zinc-900 flex items-center justify-between text-xs text-zinc-500">
                    <span>{card.category}</span>
                    {card.badge_meta && (
                      <span className="px-2.5 py-0.5 rounded-full border border-zinc-200 dark:border-zinc-800 text-[11px]">
                        {card.badge_meta}
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>

            <div className="animate-marquee-right gap-5">
              {[...safeRow2, ...safeRow2].map((card, idx) => (
                <div
                  key={`r2-${card.id}-${idx}`}
                  className="w-[320px] md:w-[370px] shrink-0 rounded-2xl border border-zinc-200 dark:border-zinc-800/90 bg-white dark:bg-zinc-950 p-6 flex flex-col justify-between shadow-sm"
                >
                  <div>
                    <span className="text-[11px] font-bold uppercase tracking-wider text-[#6C47FF]">
                      {card.eyebrow || card.category}
                    </span>
                    <h3 className="text-base font-bold mt-2 text-black dark:text-white">
                      {card.title}
                    </h3>
                    <p className="text-xs md:text-sm text-zinc-600 dark:text-zinc-400 mt-2 leading-relaxed">
                      {card.body}
                    </p>
                  </div>
                  <div className="mt-5 pt-3 border-t border-zinc-100 dark:border-zinc-900 flex items-center justify-between text-xs text-zinc-500">
                    <span>{card.category}</span>
                    {card.badge_meta && (
                      <span className="px-2.5 py-0.5 rounded-full border border-zinc-200 dark:border-zinc-800 text-[11px]">
                        {card.badge_meta}
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* 4. CREATOR & TRACKS DIRECTORY SUMMARY (CRAWLABLE FOR GOOGLE SEO) */}
      <section className="py-12 md:py-16 px-6 max-w-6xl mx-auto">
        <div className="rounded-3xl border border-zinc-200 dark:border-zinc-800/90 bg-zinc-50/70 dark:bg-[#0D0D11] p-7 md:p-10 grid grid-cols-1 md:grid-cols-12 gap-8 items-center">
          <div className="md:col-span-7 space-y-3">
            <span className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#FF6000]">
              CodeWithSpecter · By Nagaraju (@HeyNagaraju)
            </span>
            <h2 className="text-2xl md:text-3xl font-bold tracking-tight text-black dark:text-white">
              Complete Java, DSA &amp; SQL Hub — Code With Nagaraju
            </h2>
            <p className="text-sm text-zinc-600 dark:text-zinc-400 leading-relaxed">
              Built for students following <strong>HeyNagaraju</strong> (
              <strong>Code With Specter</strong> /{" "}
              <strong>Specter Code With Nagaraju</strong>). Follow our YouTube
              Series modules alongside Striver&apos;s A2Z, Love Babbar, Shradha Didi,
              Rohit Negi, Arsh Goyal, Fraz, Neetcode 150, 20 Essential DSA Patterns,
              Package Wise DSA, and SQL Sheet — all synced to your Google account.
            </p>
          </div>
          <div className="md:col-span-5 grid grid-cols-2 gap-2.5 text-xs font-semibold">
            {[
              ["YouTube Series", "/preparation/youtube-series"],
              ["DSA Sheets", "/preparation/dsa-sheets"],
              ["20 DSA Patterns", "/preparation/20-essential-dsa-patterns"],
              ["Package Wise DSA", "/preparation/package-wise-dsa-sheet"],
              ["SQL Sheet", "/preparation/sql-sheet"],
              ["@HeyNagaraju YT", settings.youtube_url],
            ].map(([label, href]) =>
              href.startsWith("http") ? (
                <a
                  key={label}
                  href={href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-3.5 py-2.5 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 hover:border-[#FF6000] transition-colors truncate text-center"
                >
                  {label}
                </a>
              ) : (
                <Link
                  key={label}
                  href={href}
                  className="px-3.5 py-2.5 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 hover:border-[#6C47FF] transition-colors truncate text-center"
                >
                  {label}
                </Link>
              )
            )}
          </div>
        </div>
      </section>

      {/* 5. FAQ SECTION */}
      {settings.show_faq && faqs.length > 0 && (
        <section className="py-16 md:py-24 px-6 max-w-6xl mx-auto">
          <h2 className="text-3xl md:text-4xl font-bold tracking-tight mb-10">
            Questions
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-[260px_1fr] gap-8 items-start">
            <div className="flex flex-row md:flex-col flex-wrap gap-2.5">
              {faqCategories.map((cat) => {
                const isActive = cat === activeCategory;
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => {
                      setActiveCategory(cat);
                      const first = faqs.find((f) => (f.category || "General") === cat);
                      setOpenFaqId(first?.id ?? null);
                    }}
                    className={cn(
                      "text-left text-xs md:text-sm rounded-full transition-all cursor-pointer",
                      isActive
                        ? "bg-zinc-100 border-2 border-black text-black dark:bg-zinc-800 dark:border-white dark:text-white px-5 py-2.5 font-semibold"
                        : "bg-transparent border border-gray-200/60 text-gray-500 dark:border-zinc-900 dark:text-zinc-400 hover:border-zinc-400 dark:hover:border-zinc-700 px-[21px] py-[11px]"
                    )}
                  >
                    {cat}
                  </button>
                );
              })}
            </div>

            <div className="rounded-2xl border border-zinc-200 dark:border-zinc-800/90 bg-white dark:bg-zinc-950 divide-y divide-zinc-200 dark:divide-zinc-800/80">
              {visibleFaqs.map((item) => {
                const isOpen = openFaqId === item.id;
                return (
                  <div key={item.id} className="px-6 py-5">
                    <button
                      type="button"
                      onClick={() => setOpenFaqId(isOpen ? null : item.id)}
                      className="w-full flex items-center justify-between gap-4 text-left font-semibold text-sm md:text-base cursor-pointer"
                    >
                      <span>{item.title}</span>
                      <ChevronDown
                        className={cn(
                          "w-4 h-4 shrink-0 text-zinc-400 transition-transform duration-200",
                          isOpen && "rotate-180 text-black dark:text-white"
                        )}
                      />
                    </button>
                    {isOpen && (
                      <p className="mt-3 text-sm text-zinc-600 dark:text-zinc-400 leading-relaxed">
                        {item.body}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </section>
      )}
    </main>
  );
}
