"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  RadarChart,
  PolarGrid,
  PolarAngleAxis,
  Radar,
} from "recharts";
import { Flame, ChevronLeft, ChevronRight, GitBranch, ArrowRight } from "lucide-react";
import type { Collection, StudyPlan, UserItemProgress, WorkspaceItem } from "@/types/database";
import { cn } from "@/lib/utils";

interface DashboardClientProps {
  progressRows: UserItemProgress[];
  collections: Collection[];
  items: Pick<WorkspaceItem, "id" | "collection_id" | "difficulty">[];
  plans: StudyPlan[];
}

type RangeKey = "6 Months" | "3 Months" | "30 Days" | "7 Days";

export function DashboardClient({
  progressRows,
  collections,
  items,
  plans,
}: DashboardClientProps) {
  const [range, setRange] = useState<RangeKey>("30 Days");
  const [monthCursor, setMonthCursor] = useState(() => {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), 1);
  });

  const completedRows = useMemo(
    () => progressRows.filter((r) => r.is_completed && r.completed_at),
    [progressRows]
  );

  const activeDayKeys = useMemo(() => {
    const set = new Set<string>();
    for (const r of completedRows) {
      if (!r.completed_at) continue;
      set.add(new Date(r.completed_at).toISOString().slice(0, 10));
    }
    return set;
  }, [completedRows]);

  const activitySeries = useMemo(() => {
    const daysCount =
      range === "7 Days"
        ? 7
        : range === "30 Days"
        ? 30
        : range === "3 Months"
        ? 90
        : 180;

    const countsByDate = new Map<string, number>();
    for (const r of completedRows) {
      if (!r.completed_at) continue;
      const key = new Date(r.completed_at).toISOString().slice(0, 10);
      countsByDate.set(key, (countsByDate.get(key) ?? 0) + 1);
    }

    const bucketSize = daysCount <= 30 ? 1 : daysCount <= 90 ? 7 : 14;
    const points: { label: string; solved: number }[] = [];
    const today = new Date();

    for (let i = daysCount - 1; i >= 0; i -= bucketSize) {
      let sum = 0;
      const start = new Date(today);
      start.setDate(today.getDate() - i);
      for (let b = 0; b < bucketSize; b++) {
        const d = new Date(start);
        d.setDate(start.getDate() + b);
        sum += countsByDate.get(d.toISOString().slice(0, 10)) ?? 0;
      }
      points.push({
        label: start.toLocaleDateString("en-US", { month: "short", day: "numeric" }),
        solved: sum,
      });
    }
    return points;
  }, [completedRows, range]);

  const calendarCells = useMemo(() => {
    const year = monthCursor.getFullYear();
    const month = monthCursor.getMonth();
    const firstDay = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const cells: { day: number | null; iso?: string }[] = [];
    for (let i = 0; i < firstDay; i++) cells.push({ day: null });
    for (let d = 1; d <= daysInMonth; d++) {
      const iso = `${year}-${String(month + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
      cells.push({ day: d, iso });
    }
    return cells;
  }, [monthCursor]);

  const currentStreak = useMemo(() => {
    let streak = 0;
    const d = new Date();
    while (activeDayKeys.has(d.toISOString().slice(0, 10))) {
      streak++;
      d.setDate(d.getDate() - 1);
    }
    return streak;
  }, [activeDayKeys]);

  const categoryBreakdown = useMemo(() => {
    const collectionKindById = new Map<string, string>();
    for (const c of collections) {
      collectionKindById.set(c.id, c.kind);
    }
    const completedItemSet = new Set(completedRows.map((r) => r.item_id));

    const buckets = [
      { label: "DSA & Java", kinds: ["dsa_sheet", "company_dsa", "package_dsa"] },
      { label: "Patterns", kinds: ["dsa_pattern"] },
      { label: "SQL", kinds: ["sql_sheet"] },
      { label: "System Design", kinds: ["system_design_sheet", "sd_playlist"] },
      { label: "Core Subjects", kinds: ["core_subject", "dsa_playlist"] },
      { label: "Interview Qs", kinds: ["role_wise", "interview_qa", "hr_qa"] },
    ];

    return buckets.map((b) => {
      const matching = items.filter((it) => {
        const k = collectionKindById.get(it.collection_id);
        return k ? b.kinds.includes(k) : false;
      });
      const done = matching.filter((it) => completedItemSet.has(it.id)).length;
      const total = matching.length;
      const pct = total > 0 ? Math.round((done / total) * 100) : 0;
      return { subject: b.label, done, total, pct };
    });
  }, [collections, items, completedRows]);

  const todayIso = new Date().toISOString().slice(0, 10);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold tracking-tight">Dashboard</h1>
          <p className="text-xs md:text-sm text-zinc-500 mt-1">
            Track your daily consistency and problem-solving metrics.
          </p>
        </div>

        <Link
          href="/preparation/planly"
          className="inline-flex items-center gap-2 px-4 py-2 rounded-full border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 text-xs font-semibold hover:border-[#FF6000] transition-colors"
        >
          <GitBranch className="w-3.5 h-3.5 text-[#FF6000]" />
          <span>{plans.length > 0 ? `${plans.length} Active Plan(s)` : "Create Study Plan"}</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </Link>
      </div>

      {/* Top Row: Activity Chart + Streak Calendar */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <div className="lg:col-span-2 rounded-2xl border border-zinc-200 dark:border-zinc-800/90 bg-white dark:bg-zinc-950 p-5 md:p-6">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
            <div>
              <h2 className="text-base font-bold">Activity</h2>
              <p className="text-xs text-zinc-500">
                Total solved in {range.toLowerCase()}:{" "}
                <strong className="text-black dark:text-white">
                  {activitySeries.reduce((acc, p) => acc + p.solved, 0)}
                </strong>
              </p>
            </div>

            <div className="inline-flex items-center rounded-xl border border-zinc-200 dark:border-zinc-800 p-1 bg-zinc-50 dark:bg-zinc-900/50">
              {(["6 Months", "3 Months", "30 Days", "7 Days"] as const).map((r) => (
                <button
                  key={r}
                  type="button"
                  onClick={() => setRange(r)}
                  className={cn(
                    "px-2.5 py-1 rounded-lg text-[11px] font-medium transition-colors cursor-pointer",
                    range === r
                      ? "bg-white dark:bg-zinc-800 text-black dark:text-white shadow-xs font-semibold"
                      : "text-zinc-500 hover:text-black dark:hover:text-white"
                  )}
                >
                  {r}
                </button>
              ))}
            </div>
          </div>

          <div className="h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={activitySeries}>
                <defs>
                  <linearGradient id="specterGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#6C47FF" stopOpacity={0.35} />
                    <stop offset="95%" stopColor="#6C47FF" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <XAxis
                  dataKey="label"
                  stroke="#71717a"
                  fontSize={11}
                  tickLine={false}
                  axisLine={false}
                  minTickGap={26}
                />
                <YAxis
                  stroke="#71717a"
                  fontSize={11}
                  tickLine={false}
                  axisLine={false}
                  allowDecimals={false}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "#09090b",
                    borderColor: "#27272a",
                    borderRadius: "12px",
                    fontSize: "12px",
                    color: "#fff",
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="solved"
                  stroke="#6C47FF"
                  strokeWidth={2.2}
                  fill="url(#specterGrad)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Streak Calendar */}
        <div className="rounded-2xl border border-zinc-200 dark:border-zinc-800/90 bg-white dark:bg-zinc-950 p-5 md:p-6">
          <div className="flex items-center justify-between mb-1">
            <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#FF6000]">
              <Flame className="w-3.5 h-3.5" />
              <span>Streak · {currentStreak}d</span>
            </span>
          </div>

          <div className="flex items-center justify-between mb-4">
            <h2 className="text-base font-bold">
              {monthCursor.toLocaleDateString("en-US", {
                month: "long",
                year: "numeric",
              })}
            </h2>
            <div className="flex items-center gap-1">
              <button
                type="button"
                aria-label="Previous month"
                onClick={() =>
                  setMonthCursor(
                    (d) => new Date(d.getFullYear(), d.getMonth() - 1, 1)
                  )
                }
                className="p-1.5 rounded-lg hover:bg-zinc-100 dark:hover:bg-zinc-900 cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                aria-label="Next month"
                onClick={() =>
                  setMonthCursor(
                    (d) => new Date(d.getFullYear(), d.getMonth() + 1, 1)
                  )
                }
                className="p-1.5 rounded-lg hover:bg-zinc-100 dark:hover:bg-zinc-900 cursor-pointer"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="grid grid-cols-7 gap-1 text-center text-[11px] text-zinc-500 mb-2">
            {["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"].map((d) => (
              <div key={d} className="py-1 font-medium">
                {d}
              </div>
            ))}
          </div>

          <div className="grid grid-cols-7 gap-1 text-center text-xs">
            {calendarCells.map((cell, idx) => {
              if (!cell.day || !cell.iso) return <div key={`empty-${idx}`} />;
              const isSolvedDay = activeDayKeys.has(cell.iso);
              const isToday = cell.iso === todayIso;
              return (
                <div
                  key={cell.iso}
                  className={cn(
                    "py-1.5 rounded-full text-xs transition-colors",
                    isSolvedDay
                      ? "bg-[#FF6000] text-white font-bold"
                      : isToday
                      ? "border border-[#FF6000] text-[#FF6000] font-semibold"
                      : "text-zinc-600 dark:text-zinc-400"
                  )}
                >
                  {cell.day}
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Bottom Row: Skill Analysis Radar + Category Breakdown */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="rounded-2xl border border-zinc-200 dark:border-zinc-800/90 bg-white dark:bg-zinc-950 p-5 md:p-6">
          <h2 className="text-base font-bold mb-2">Skill Analysis</h2>
          <p className="text-xs text-zinc-500 mb-4">
            Completion ratio across core preparation tracks.
          </p>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <RadarChart data={categoryBreakdown}>
                <PolarGrid stroke="#27272a" />
                <PolarAngleAxis
                  dataKey="subject"
                  tick={{ fill: "#a1a1aa", fontSize: 11 }}
                />
                <Radar
                  dataKey="pct"
                  stroke="#FF6000"
                  fill="#FF6000"
                  fillOpacity={0.25}
                />
              </RadarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-2xl border border-zinc-200 dark:border-zinc-800/90 bg-white dark:bg-zinc-950 p-5 md:p-6">
          <h2 className="text-base font-bold mb-2">Category Breakdown</h2>
          <p className="text-xs text-zinc-500 mb-5">
            Track solved items in every category.
          </p>
          <div className="space-y-4">
            {categoryBreakdown.map((cat) => (
              <div key={cat.subject} className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium">{cat.subject}</span>
                  <span className="text-zinc-500 font-mono">
                    {cat.done}/{cat.total} ({cat.pct}%)
                  </span>
                </div>
                <div className="h-2 w-full rounded-full bg-zinc-200 dark:bg-zinc-900 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-[#6C47FF] to-[#FF6000] transition-all"
                    style={{ width: `${cat.pct}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
