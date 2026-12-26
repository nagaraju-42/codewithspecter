import React from "react";

export default function PreparationLoading() {
  return (
    <div className="space-y-6 animate-pulse">
      <div className="space-y-3">
        <div className="h-8 w-64 rounded-xl bg-zinc-200 dark:bg-zinc-800/80" />
        <div className="h-4 w-full max-w-2xl rounded-lg bg-zinc-200/80 dark:bg-zinc-900" />
        <div className="h-3 w-40 rounded-lg bg-zinc-200/60 dark:bg-zinc-900" />
      </div>

      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="h-20 w-56 rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-zinc-100 dark:bg-[#141418]" />
        <div className="flex items-center gap-2">
          <div className="h-10 w-64 rounded-full bg-zinc-200 dark:bg-zinc-800/70" />
          <div className="h-10 w-44 rounded-full bg-zinc-200 dark:bg-zinc-800/70" />
        </div>
      </div>

      <div className="space-y-3">
        {Array.from({ length: 6 }).map((_, idx) => (
          <div
            key={idx}
            className="h-14 rounded-xl border border-zinc-200 dark:border-zinc-800/85 bg-white dark:bg-[#141418]"
          />
        ))}
      </div>
    </div>
  );
}
