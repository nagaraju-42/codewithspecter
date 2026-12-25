"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  Bookmark,
  Flag,
  Clock,
  Send,
  ChevronLeft,
  ChevronRight,
  LayoutGrid,
  CheckCircle2,
  XCircle,
} from "lucide-react";
import type { AptitudeQuestion, AptitudeTest, AptitudeTopic } from "@/types/database";
import { cn } from "@/lib/utils";

interface AptitudeRunnerProps {
  topic: AptitudeTopic;
  test: AptitudeTest;
  questions: AptitudeQuestion[];
}

export function AptitudeRunner({ topic, test, questions }: AptitudeRunnerProps) {
  const totalSeconds = (test.duration_minutes || 30) * 60;
  const [secondsLeft, setSecondsLeft] = useState(totalSeconds);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [markedIds, setMarkedIds] = useState<string[]>([]);
  const [bookmarkedIds, setBookmarkedIds] = useState<string[]>([]);
  const [submitted, setSubmitted] = useState<{
    score: number;
    maxScore: number;
  } | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (submitted) return;
    const timer = window.setInterval(() => {
      setSecondsLeft((s) => {
        if (s <= 1) {
          window.clearInterval(timer);
          return 0;
        }
        return s - 1;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [submitted]);

  const formatTime = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
  };

  const currentQ = questions[currentIdx];

  const grouped = useMemo(() => {
    const easy: { q: AptitudeQuestion; idx: number }[] = [];
    const med: { q: AptitudeQuestion; idx: number }[] = [];
    const hard: { q: AptitudeQuestion; idx: number }[] = [];
    questions.forEach((q, idx) => {
      if (q.difficulty === "Easy") easy.push({ q, idx });
      else if (q.difficulty === "Medium") med.push({ q, idx });
      else hard.push({ q, idx });
    });
    return { easy, med, hard };
  }, [questions]);

  const handleSubmit = async () => {
    if (submitting || submitted) return;
    setSubmitting(true);
    try {
      const res = await fetch("/api/aptitude/submit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          testId: test.id,
          answers,
          markedIds,
          bookmarkedIds,
          timeSpentSeconds: totalSeconds - secondsLeft,
        }),
      });
      const data = await res.json();
      if (data?.attempt) {
        setSubmitted({
          score: data.attempt.score,
          maxScore: data.attempt.max_score,
        });
      } else {
        let localScore = 0;
        let max = 0;
        questions.forEach((q) => {
          max += q.marks;
          if (answers[q.id] === q.correct_index) localScore += q.marks;
        });
        setSubmitted({ score: localScore, maxScore: max });
      }
    } finally {
      setSubmitting(false);
    }
  };

  if (questions.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-zinc-300 dark:border-zinc-800 p-10 text-center space-y-3">
        <p className="text-sm font-semibold">This test has no questions yet.</p>
        <Link
          href={`/preparation/aptitude/${topic.slug}`}
          className="inline-block text-xs text-[#6C47FF] hover:underline"
        >
          Back to {topic.title}
        </Link>
      </div>
    );
  }

  const answeredCount = Object.keys(answers).length;
  const remainingCount = questions.length - answeredCount;

  return (
    <div className="space-y-5">
      {/* Focused Test Runner Header matching hynts.in */}
      <div className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 px-5 py-3.5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2 text-xs md:text-sm">
          <Link
            href={`/preparation/aptitude/${topic.slug}`}
            className="text-zinc-500 hover:text-black dark:hover:text-white"
          >
            {topic.title}
          </Link>
          <span className="text-zinc-500">/</span>
          <span className="font-bold">{test.title}</span>
        </div>

        <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900 text-xs font-mono font-semibold">
          <Clock className="w-3.5 h-3.5 text-[#FF6000]" />
          <span>{formatTime(secondsLeft)}</span>
        </div>

        {submitted ? (
          <div className="px-4 py-1.5 rounded-xl bg-emerald-500/15 border border-emerald-500/40 text-emerald-500 text-xs font-bold">
            Score: {submitted.score} / {submitted.maxScore}
          </div>
        ) : (
          <button
            type="button"
            onClick={handleSubmit}
            disabled={submitting}
            className="inline-flex items-center gap-2 px-5 py-2 rounded-xl bg-[#FF6000] text-white text-xs font-bold hover:opacity-90 cursor-pointer"
          >
            <Send className="w-3.5 h-3.5" />
            <span>{submitting ? "Submitting..." : "Submit"}</span>
          </button>
        )}
      </div>

      {/* 2-Column Body */}
      <div className="grid grid-cols-1 lg:grid-cols-[1fr_320px] gap-5 items-start">
        {/* Question Card */}
        <div className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 p-6 md:p-8 space-y-6">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <span className="text-xs font-semibold text-zinc-500">
                Question {currentIdx + 1}
              </span>
              <span
                className={cn(
                  "px-2.5 py-0.5 rounded-full text-[11px] font-semibold border",
                  currentQ.difficulty === "Easy"
                    ? "bg-emerald-500/15 text-emerald-500 border-emerald-500/30"
                    : currentQ.difficulty === "Medium"
                    ? "bg-amber-500/15 text-amber-500 border-amber-500/30"
                    : "bg-red-500/15 text-red-500 border-red-500/30"
                )}
              >
                {currentQ.difficulty}
              </span>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() =>
                  setBookmarkedIds((prev) =>
                    prev.includes(currentQ.id)
                      ? prev.filter((x) => x !== currentQ.id)
                      : [...prev, currentQ.id]
                  )
                }
                title="Bookmark question"
                className={cn(
                  "p-2 rounded-lg border transition-colors cursor-pointer",
                  bookmarkedIds.includes(currentQ.id)
                    ? "border-amber-400 bg-amber-400/10 text-amber-400"
                    : "border-zinc-200 dark:border-zinc-800 text-zinc-400"
                )}
              >
                <Bookmark className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() =>
                  setMarkedIds((prev) =>
                    prev.includes(currentQ.id)
                      ? prev.filter((x) => x !== currentQ.id)
                      : [...prev, currentQ.id]
                  )
                }
                title="Mark for review"
                className={cn(
                  "p-2 rounded-lg border transition-colors cursor-pointer",
                  markedIds.includes(currentQ.id)
                    ? "border-fuchsia-500 bg-fuchsia-500/15 text-fuchsia-400"
                    : "border-zinc-200 dark:border-zinc-800 text-zinc-400"
                )}
              >
                <Flag className="w-4 h-4" />
              </button>
            </div>
          </div>

          <h2 className="text-base md:text-lg font-semibold leading-relaxed">
            {currentQ.prompt}
          </h2>

          <div className="space-y-3">
            {currentQ.options.map((opt, optIdx) => {
              const selected = answers[currentQ.id] === optIdx;
              const isCorrect = optIdx === currentQ.correct_index;

              return (
                <button
                  key={optIdx}
                  type="button"
                  disabled={Boolean(submitted)}
                  onClick={() =>
                    setAnswers((prev) => ({ ...prev, [currentQ.id]: optIdx }))
                  }
                  className={cn(
                    "w-full flex items-center justify-between gap-3 px-4 py-3.5 rounded-xl border text-left text-sm transition-all cursor-pointer",
                    submitted && isCorrect
                      ? "border-emerald-500 bg-emerald-500/10"
                      : submitted && selected && !isCorrect
                      ? "border-red-500 bg-red-500/10"
                      : selected
                      ? "border-[#FF6000] bg-[#FF6000]/10"
                      : "border-zinc-200 dark:border-zinc-800 hover:border-zinc-400 dark:hover:border-zinc-600"
                  )}
                >
                  <div className="flex items-center gap-3">
                    <span
                      className={cn(
                        "w-4 h-4 rounded-full border flex items-center justify-center shrink-0",
                        selected
                          ? "border-[#FF6000]"
                          : "border-zinc-400 dark:border-zinc-600"
                      )}
                    >
                      {selected && (
                        <span className="w-2 h-2 rounded-full bg-[#FF6000]" />
                      )}
                    </span>
                    <span>{opt}</span>
                  </div>
                  {submitted && isCorrect && (
                    <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
                  )}
                  {submitted && selected && !isCorrect && (
                    <XCircle className="w-4 h-4 text-red-500 shrink-0" />
                  )}
                </button>
              );
            })}
          </div>

          {submitted && currentQ.explanation && (
            <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900/50 p-4 text-xs text-zinc-600 dark:text-zinc-300 leading-relaxed">
              <strong className="block mb-1 text-black dark:text-white">
                Explanation:
              </strong>
              {currentQ.explanation}
            </div>
          )}

          <div className="pt-4 border-t border-zinc-200 dark:border-zinc-800 flex items-center justify-between">
            <button
              type="button"
              disabled={currentIdx === 0}
              onClick={() => setCurrentIdx((i) => Math.max(0, i - 1))}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-zinc-500 hover:text-black dark:hover:text-white disabled:opacity-40 cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
              <span>Previous</span>
            </button>

            <button
              type="button"
              disabled={currentIdx === questions.length - 1}
              onClick={() =>
                setCurrentIdx((i) => Math.min(questions.length - 1, i + 1))
              }
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-black dark:text-white disabled:opacity-40 cursor-pointer"
            >
              <span>Next</span>
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Question Palette Sidebar */}
        <div className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 p-5 space-y-5">
          <div className="flex items-center justify-between text-xs font-bold">
            <span className="inline-flex items-center gap-2">
              <LayoutGrid className="w-4 h-4 text-zinc-400" />
              <span>Question Palette</span>
            </span>
            <span className="text-zinc-500 font-mono">1-{questions.length}</span>
          </div>

          <div className="grid grid-cols-3 gap-2 text-center">
            <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 p-2.5">
              <p className="text-sm font-bold">{answeredCount}</p>
              <p className="text-[10px] text-zinc-500">Answered</p>
            </div>
            <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 p-2.5">
              <p className="text-sm font-bold">{remainingCount}</p>
              <p className="text-[10px] text-zinc-500">Remaining</p>
            </div>
            <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 p-2.5">
              <p className="text-sm font-bold text-fuchsia-400">{markedIds.length}</p>
              <p className="text-[10px] text-zinc-500">Marked</p>
            </div>
          </div>

          {[
            { label: "EASY (1 MARK)", items: grouped.easy },
            { label: "MEDIUM (2 MARKS)", items: grouped.med },
            { label: "HARD (3 MARKS)", items: grouped.hard },
          ]
            .filter((g) => g.items.length > 0)
            .map((grp) => (
              <div key={grp.label} className="space-y-2">
                <p className="text-[10px] font-bold tracking-wider text-zinc-500">
                  {grp.label}
                </p>
                <div className="grid grid-cols-5 gap-1.5">
                  {grp.items.map(({ q, idx }) => {
                    const isCur = idx === currentIdx;
                    const isAns = answers[q.id] !== undefined;
                    const isMarked = markedIds.includes(q.id);
                    return (
                      <button
                        key={q.id}
                        type="button"
                        onClick={() => setCurrentIdx(idx)}
                        className={cn(
                          "py-1.5 rounded-lg border text-xs font-mono font-semibold transition-colors cursor-pointer",
                          isCur
                            ? "border-[#FF6000] bg-[#FF6000]/20 text-[#FF6000]"
                            : isMarked
                            ? "border-fuchsia-500/60 bg-fuchsia-500/10 text-fuchsia-400"
                            : isAns
                            ? "border-emerald-500/60 bg-emerald-500/10 text-emerald-500"
                            : "border-zinc-200 dark:border-zinc-800 text-zinc-500 hover:border-zinc-400"
                        )}
                      >
                        {idx + 1}
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
        </div>
      </div>
    </div>
  );
}
