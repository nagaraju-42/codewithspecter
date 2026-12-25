"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  GitBranch,
  Calendar,
  Check,
  ChevronDown,
  ChevronUp,
  Trash2,
  CheckCircle2,
  Plus,
} from "lucide-react";
import type { Collection, StudyPlan } from "@/types/database";
import { cn } from "@/lib/utils";

interface PlanlyClientProps {
  collections: Collection[];
  initialPlans: StudyPlan[];
}

const DURATIONS = [30, 60, 90, 120] as const;

export function PlanlyClient({ collections, initialPlans }: PlanlyClientProps) {
  const [plans, setPlans] = useState<StudyPlan[]>(initialPlans);
  const [creating, setCreating] = useState(initialPlans.length === 0);
  const [title, setTitle] = useState("");
  const [durationDays, setDurationDays] = useState<number>(60);
  const [customMode, setCustomMode] = useState(false);
  const [targetDate, setTargetDate] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() + 60);
    return d.toISOString().slice(0, 10);
  });
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [saving, setSaving] = useState(false);

  const groupedCollections = useMemo(() => {
    const groups: { title: string; items: Collection[] }[] = [
      {
        title: "Java & DSA Sheets",
        items: collections.filter((c) =>
          ["dsa_sheet", "company_dsa", "dsa_pattern", "package_dsa"].includes(c.kind)
        ),
      },
      {
        title: "SQL & System Design",
        items: collections.filter((c) =>
          ["sql_sheet", "system_design_sheet", "sd_playlist"].includes(c.kind)
        ),
      },
      {
        title: "Core Subjects & Playlists",
        items: collections.filter((c) =>
          ["core_subject", "dsa_playlist", "role_wise", "interview_qa"].includes(c.kind)
        ),
      },
    ];
    return groups.filter((g) => g.items.length > 0);
  }, [collections]);

  const [openGroups, setOpenGroups] = useState<Record<string, boolean>>({
    "Java & DSA Sheets": true,
    "SQL & System Design": true,
    "Core Subjects & Playlists": true,
  });

  const handleSelectDuration = (days: number) => {
    setCustomMode(false);
    setDurationDays(days);
    const d = new Date();
    d.setDate(d.getDate() + days);
    setTargetDate(d.toISOString().slice(0, 10));
  };

  const toggleCol = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    setSaving(true);
    try {
      const res = await fetch("/api/plans", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: title.trim(),
          durationDays,
          targetDate,
          selectedCollectionIds: selectedIds,
        }),
      });
      const data = await res.json();
      if (data?.plan) {
        setPlans((prev) => [data.plan, ...prev]);
        setTitle("");
        setSelectedIds([]);
        setCreating(false);
      }
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    setPlans((prev) => prev.filter((p) => p.id !== id));
    await fetch(`/api/plans?id=${encodeURIComponent(id)}`, { method: "DELETE" }).catch(
      () => {}
    );
  };

  const handleComplete = async (plan: StudyPlan) => {
    const nextStatus = plan.status === "completed" ? "active" : "completed";
    setPlans((prev) =>
      prev.map((p) => (p.id === plan.id ? { ...p, status: nextStatus } : p))
    );
    await fetch("/api/plans", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: plan.id, status: nextStatus }),
    }).catch(() => {});
  };

  const collectionMap = useMemo(
    () => new Map(collections.map((c) => [c.id, c])),
    [collections]
  );

  return (
    <div className="space-y-7">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold flex items-center gap-2.5">
            <GitBranch className="w-6 h-6 text-[#FF6000]" />
            <span>Planly</span>
          </h1>
          <p className="text-xs md:text-sm text-zinc-500 mt-1">
            Your Custom Interview &amp; Java Preparation Roadmap
          </p>
        </div>

        <button
          type="button"
          onClick={() => setCreating((c) => !c)}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-full border border-[#FF6000]/40 bg-[#FF6000]/10 text-[#FF6000] text-xs font-semibold hover:bg-[#FF6000]/20 cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>{creating ? "Close Form" : "New Plan"}</span>
        </button>
      </div>

      {creating && (
        <form
          onSubmit={handleCreate}
          className="rounded-2xl border border-zinc-200 dark:border-zinc-800/90 bg-white dark:bg-zinc-950 p-6 space-y-6"
        >
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold">Create Plan</h2>
            <button
              type="button"
              onClick={() => setCreating(false)}
              className="text-xs text-zinc-500 hover:text-black dark:hover:text-white cursor-pointer"
            >
              Cancel
            </button>
          </div>

          <div className="space-y-4">
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., 60-Day Java + DSA Placement Sprint"
              className="w-full rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-black px-4 py-3 text-sm focus:outline-none focus:border-[#FF6000]"
            />

            <div className="flex flex-wrap items-center gap-2">
              {DURATIONS.map((d) => {
                const active = !customMode && durationDays === d;
                return (
                  <button
                    key={d}
                    type="button"
                    onClick={() => handleSelectDuration(d)}
                    className={cn(
                      "px-4 py-2 rounded-xl border text-xs font-medium transition-colors cursor-pointer",
                      active
                        ? "border-[#FF6000] bg-[#FF6000]/10 text-[#FF6000] font-semibold"
                        : "border-zinc-200 dark:border-zinc-800 text-zinc-500 hover:text-black dark:hover:text-white"
                    )}
                  >
                    {d}d
                  </button>
                );
              })}
              <button
                type="button"
                onClick={() => setCustomMode(true)}
                className={cn(
                  "px-4 py-2 rounded-xl border text-xs font-medium transition-colors cursor-pointer",
                  customMode
                    ? "border-[#FF6000] bg-[#FF6000]/10 text-[#FF6000] font-semibold"
                    : "border-zinc-200 dark:border-zinc-800 text-zinc-500 hover:text-black dark:hover:text-white"
                )}
              >
                Custom
              </button>

              {customMode && (
                <input
                  type="number"
                  min={1}
                  max={365}
                  value={durationDays}
                  onChange={(e) => setDurationDays(Number(e.target.value) || 30)}
                  className="w-24 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-black px-3 py-2 text-xs"
                />
              )}
            </div>

            <div className="relative">
              <input
                type="date"
                value={targetDate}
                onChange={(e) => setTargetDate(e.target.value)}
                className="w-full rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-black px-4 py-3 text-sm focus:outline-none focus:border-[#FF6000]"
              />
              <Calendar className="w-4 h-4 text-[#FF6000] absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none" />
            </div>
          </div>

          <div className="space-y-3">
            <h3 className="text-sm font-bold">Select Topics &amp; Sheets</h3>

            {groupedCollections.length === 0 ? (
              <p className="text-xs text-zinc-500 rounded-xl border border-dashed border-zinc-300 dark:border-zinc-800 p-4">
                Add your Java/DSA sheets from `/admin` first so you can attach them to
                your roadmap here. You can still save a custom plan title and deadline!
              </p>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {groupedCollections.map((grp) => {
                  const open = openGroups[grp.title];
                  return (
                    <div
                      key={grp.title}
                      className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50/50 dark:bg-black/40 overflow-hidden"
                    >
                      <button
                        type="button"
                        onClick={() =>
                          setOpenGroups((prev) => ({
                            ...prev,
                            [grp.title]: !prev[grp.title],
                          }))
                        }
                        className="w-full px-4 py-3 flex items-center justify-between text-xs font-bold border-b border-zinc-200 dark:border-zinc-800 cursor-pointer"
                      >
                        <span>{grp.title}</span>
                        {open ? (
                          <ChevronUp className="w-4 h-4 text-zinc-400" />
                        ) : (
                          <ChevronDown className="w-4 h-4 text-zinc-400" />
                        )}
                      </button>

                      {open && (
                        <div className="p-3 space-y-2 max-h-60 overflow-y-auto">
                          {grp.items.map((col) => {
                            const checked = selectedIds.includes(col.id);
                            return (
                              <button
                                key={col.id}
                                type="button"
                                onClick={() => toggleCol(col.id)}
                                className={cn(
                                  "w-full flex items-center gap-2.5 px-3 py-2 rounded-lg border text-left text-xs transition-colors cursor-pointer",
                                  checked
                                    ? "border-[#FF6000] bg-[#FF6000]/10 font-medium"
                                    : "border-zinc-200 dark:border-zinc-800 hover:border-zinc-400"
                                )}
                              >
                                <span
                                  className={cn(
                                    "w-4 h-4 rounded border flex items-center justify-center shrink-0",
                                    checked
                                      ? "bg-[#FF6000] border-[#FF6000] text-white"
                                      : "border-zinc-400"
                                  )}
                                >
                                  {checked && <Check className="w-3 h-3" />}
                                </span>
                                <span className="truncate">{col.title}</span>
                              </button>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={saving || !title.trim()}
              className="px-6 py-2.5 rounded-full bg-[#FF6000] text-white text-xs font-bold hover:opacity-90 disabled:opacity-50 cursor-pointer"
            >
              {saving ? "Saving Plan..." : "Save Roadmap"}
            </button>
          </div>
        </form>
      )}

      {/* Existing Saved Plans */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {plans.map((plan) => (
          <div
            key={plan.id}
            className="rounded-2xl border border-zinc-200 dark:border-zinc-800/90 bg-white dark:bg-zinc-950 p-5 space-y-4"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="text-base font-bold">{plan.title}</h3>
                  <span
                    className={cn(
                      "px-2 py-0.5 rounded-full text-[10px] font-semibold",
                      plan.status === "completed"
                        ? "bg-emerald-500/15 text-emerald-500"
                        : "bg-[#FF6000]/15 text-[#FF6000]"
                    )}
                  >
                    {plan.status}
                  </span>
                </div>
                <p className="text-xs text-zinc-500 mt-1">
                  {plan.duration_days} Days
                  {plan.target_date ? ` · Target: ${plan.target_date}` : ""}
                </p>
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => handleComplete(plan)}
                  title="Toggle completed"
                  className="p-2 rounded-lg hover:bg-zinc-100 dark:hover:bg-zinc-900 text-emerald-500 cursor-pointer"
                >
                  <CheckCircle2 className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => handleDelete(plan.id)}
                  title="Delete plan"
                  className="p-2 rounded-lg hover:bg-red-500/10 text-red-500 cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>

            {plan.selected_collection_ids.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {plan.selected_collection_ids.map((cid) => {
                  const col = collectionMap.get(cid);
                  if (!col) return null;
                  return (
                    <Link
                      key={cid}
                      href={`/preparation/dsa-sheets/${col.slug}`}
                      className="px-2.5 py-1 rounded-lg border border-zinc-200 dark:border-zinc-800 text-xs hover:border-[#6C47FF]"
                    >
                      {col.title}
                    </Link>
                  );
                })}
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
