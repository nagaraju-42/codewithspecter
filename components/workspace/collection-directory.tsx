"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  Search,
  ListChecks,
  ArrowUpRight,
  Code2,
  Building2,
  PlaySquare,
  BookOpen,
  Users,
  Mail,
  Sparkles,
} from "lucide-react";
import type { Collection } from "@/types/database";

interface CollectionDirectoryProps {
  title: string;
  subtitle: string;
  basePath: string;
  collections: (Collection & { item_count: number })[];
  searchable?: boolean;
  searchPlaceholder?: string;
  itemLabel?: string;
}

function getCollectionIcon(iconName: string) {
  switch (iconName) {
    case "Building2":
      return Building2;
    case "PlaySquare":
      return PlaySquare;
    case "BookOpen":
      return BookOpen;
    case "Users":
      return Users;
    case "Mail":
      return Mail;
    case "Sparkles":
      return Sparkles;
    default:
      return Code2;
  }
}

export function CollectionDirectory({
  title,
  subtitle,
  basePath,
  collections,
  searchable = true,
  searchPlaceholder = "Search topics, companies, or tracks...",
  itemLabel = "Questions",
}: CollectionDirectoryProps) {
  const [query, setQuery] = useState("");

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return collections;
    return collections.filter(
      (c) =>
        c.title.toLowerCase().includes(q) ||
        c.description.toLowerCase().includes(q) ||
        c.sub_category.toLowerCase().includes(q)
    );
  }, [collections, query]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl md:text-4xl font-bold tracking-tight">{title}</h1>
        <p className="mt-2 text-sm text-zinc-600 dark:text-zinc-400 max-w-2xl">
          {subtitle}
        </p>
      </div>

      {searchable && (
        <div className="relative max-w-xl">
          <Search className="w-4 h-4 text-zinc-400 absolute left-4 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={searchPlaceholder}
            className="w-full pl-11 pr-4 py-3 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 text-sm focus:outline-none focus:border-[#6C47FF]"
          />
        </div>
      )}

      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-zinc-300 dark:border-zinc-800 p-10 text-center space-y-2">
          <p className="text-sm font-semibold">Nothing uploaded in this section yet</p>
          <p className="text-xs text-zinc-500">
            Create collections and add items from the Admin CMS (`/admin`) to populate
            this page automatically.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {filtered.map((col) => {
            const Icon = getCollectionIcon(col.icon_name);
            return (
              <Link
                key={col.id}
                href={`${basePath}/${col.slug}`}
                className="group rounded-2xl border border-zinc-200 dark:border-zinc-800/90 bg-white dark:bg-zinc-950 overflow-hidden hover:border-zinc-400 dark:hover:border-zinc-600 transition-all flex flex-col justify-between"
              >
                {col.cover_image_url && (
                  <div className="aspect-video w-full bg-zinc-900 overflow-hidden border-b border-zinc-200 dark:border-zinc-800">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={col.cover_image_url}
                      alt={col.title}
                      className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
                    />
                  </div>
                )}

                <div className="p-5 flex-1 flex flex-col justify-between">
                  <div>
                    <div className="flex items-start justify-between gap-3">
                      <div className="w-10 h-10 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900 flex items-center justify-center shrink-0">
                        <Icon className="w-5 h-5 text-[#FF6000]" />
                      </div>
                      <ArrowUpRight className="w-4 h-4 text-zinc-400 group-hover:text-black dark:group-hover:text-white transition-colors" />
                    </div>

                    <h2 className="mt-4 text-base font-bold group-hover:text-[#6C47FF] transition-colors">
                      {col.title}
                    </h2>
                    {col.description && (
                      <p className="mt-1.5 text-xs text-zinc-600 dark:text-zinc-400 line-clamp-2 leading-relaxed">
                        {col.description}
                      </p>
                    )}
                  </div>

                  <div className="mt-5 pt-3 border-t border-zinc-100 dark:border-zinc-900 flex items-center justify-between text-xs text-zinc-500">
                    <span className="inline-flex items-center gap-1.5">
                      <ListChecks className="w-3.5 h-3.5" />
                      <span>
                        {col.item_count} {itemLabel}
                      </span>
                    </span>
                    {col.badge_text && (
                      <span className="px-2 py-0.5 rounded-full border border-zinc-200 dark:border-zinc-800 text-[10px]">
                        {col.badge_text}
                      </span>
                    )}
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
