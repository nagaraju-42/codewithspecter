import React from "react";
import { notFound } from "next/navigation";
import { getAptitudeTestSession } from "@/lib/data/queries";
import { AptitudeRunner } from "@/components/workspace/aptitude-runner";

export const dynamic = "force-dynamic";

export default async function AptitudeTestRunnerPage({
  params,
}: {
  params: Promise<{ topic: string; test: string }>;
}) {
  const { topic: topicSlug, test: testSlug } = await params;
  const { topic, test, questions } = await getAptitudeTestSession(
    topicSlug,
    testSlug
  );
  if (!topic || !test) notFound();

  return <AptitudeRunner topic={topic} test={test} questions={questions} />;
}
