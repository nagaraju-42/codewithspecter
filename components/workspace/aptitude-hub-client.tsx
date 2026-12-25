"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { Search, Trophy, ArrowUpRight } from "lucide-react";
import type { AptitudeTopic } from "@/types/database";
import { cn } from "@/lib/utils";

interface AptitudeHubClientProps {
  topics: (AptitudeTopic & { test_count: number })[];
}

export function AptitudeHubClient({ topics }: AptitudeHubClientProps) {
  const [category, setCategory] = useState<"All" | "Technical" | "Non Technical">("All");
  const [query, setQuery] = useState("");

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return topics.filter((t) => {
      if (category !== "All" && t.category !== category) return false;
      if (
        q &&
        !t.title.toLowerCase().includes(q) &&
        !t.description.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [topics, category, query]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl md:text-4xl font-bold tracking-tight">Aptitude Arena</h1>
        <p className="mt-2 text-sm text-zinc-600 dark:text-zinc-400">
          Timed technical &amp; aptitude mock tests with weighted Easy/Medium/Hard
          question palettes.
        </p>
      </div>

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="inline-flex items-center gap-1.5 rounded-full border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 p-1">
          {(["All", "Technical", "Non Technical"] as const).map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategory(cat)}
              className={cn(
                "px-4 py-1.5 rounded-full text-xs font-medium transition-colors cursor-pointer",
                category === cat
                  ? "bg-zinc-100 dark:bg-zinc-800 border border-black dark:border-white text-black dark:text-white font-semibold"
                  : "text-zinc-500 hover:text-black dark:hover:text-white"
              )}
            >
              {cat}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="w-4 h-4 text-zinc-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search aptitude topics..."
            className="w-full pl-10 pr-4 py-2 rounded-full border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 text-xs focus:outline-none focus:border-[#6C47FF]"
          />
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-zinc-300 dark:border-zinc-800 p-10 text-center space-y-2">
          <p className="text-sm font-semibold">No aptitude topics published yet</p>
          <p className="text-xs text-zinc-500">
            Create topics and timed tests inside `/admin` under Aptitude Arena.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {filtered.map((topic) => (
            <Link
              key={topic.id}
              href={`/preparation/aptitude/${topic.slug}`}
              className="group rounded-2xl border border-zinc-200 dark:border-zinc-800/90 bg-white dark:bg-zinc-950 p-5 hover:border-zinc-400 dark:hover:border-zinc-600 transition-all flex flex-col justify-between"
            >
              <div>
                <div className="flex items-start justify-between">
                  <div className="w-10 h-10 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900 flex items-center justify-center">
                    <Trophy className="w-5 h-5 text-[#FF6000]" />
                  </div>
                  <ArrowUpRight className="w-4 h-4 text-zinc-400 group-hover:text-black dark:group-hover:text-white" />
                </div>
                <h2 className="mt-4 text-base font-bold">{topic.title}</h2>
                {topic.description && (
                  <p className="mt-1.5 text-xs text-zinc-500 line-clamp-2">
                    {topic.description}
                  </p>
                )}
              </div>

              <div className="mt-5 pt-3 border-t border-zinc-100 dark:border-zinc-900 flex items-center justify-between text-xs text-zinc-500">
                <span>{topic.test_count} Test(s)</span>
                <span className="px-2 py-0.5 rounded-full border border-zinc-200 dark:border-zinc-800 text-[10px]">
                  {topic.category}
                </span>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
