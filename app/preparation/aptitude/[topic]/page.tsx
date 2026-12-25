import React from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Clock, ArrowRight, Trophy } from "lucide-react";
import { getAptitudeTopicTests } from "@/lib/data/queries";

export const dynamic = "force-dynamic";

export default async function AptitudeTopicTestsPage({
  params,
}: {
  params: Promise<{ topic: string }>;
}) {
  const { topic: topicSlug } = await params;
  const { topic, tests } = await getAptitudeTopicTests(topicSlug);
  if (!topic) notFound();

  return (
    <div className="space-y-6">
      <div>
        <span className="text-xs font-bold uppercase tracking-wider text-[#FF6000]">
          {topic.category}
        </span>
        <h1 className="text-2xl md:text-4xl font-bold tracking-tight mt-1">
          {topic.title}
        </h1>
        {topic.description && (
          <p className="mt-2 text-sm text-zinc-600 dark:text-zinc-400">
            {topic.description}
          </p>
        )}
      </div>

      {tests.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-zinc-300 dark:border-zinc-800 p-10 text-center">
          <p className="text-sm font-semibold">No timed tests added to this topic yet.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {tests.map((t) => (
            <Link
              key={t.id}
              href={`/preparation/aptitude/${topic.slug}/${t.slug}`}
              className="group rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 p-5 flex items-center justify-between gap-4 hover:border-[#FF6000] transition-colors"
            >
              <div className="space-y-1.5">
                <div className="flex items-center gap-2">
                  <Trophy className="w-4 h-4 text-[#FF6000]" />
                  <h2 className="text-base font-bold">{t.title}</h2>
                </div>
                <div className="flex items-center gap-3 text-xs text-zinc-500">
                  <span className="inline-flex items-center gap-1">
                    <Clock className="w-3.5 h-3.5" />
                    {t.duration_minutes} min
                  </span>
                  <span>·</span>
                  <span>{t.question_count} Questions</span>
                </div>
              </div>
              <ArrowRight className="w-4 h-4 text-zinc-400 group-hover:text-[#FF6000]" />
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
