import React from "react";
import { CollectionSlugView, KindDirectoryView } from "@/components/workspace/kind-page-views";
import { getCollectionDetail } from "@/lib/data/queries";

export const dynamic = "force-dynamic";

export default async function CoreSubjectDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const detail = await getCollectionDetail(slug);
  if (detail.collection) {
    return <CollectionSlugView slug={slug} />;
  }

  return (
    <KindDirectoryView
      kind="core_subject"
      title={slug === "java-series" ? "Java Series Course Vault" : "Core Subjects"}
      subtitle="Every Java concept, code walkthrough, and problem solved in the @HeyNagaraju YouTube course."
      basePath="/preparation/core-subjects"
      itemLabel="Lessons"
    />
  );
}
