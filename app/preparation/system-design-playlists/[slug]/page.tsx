import React from "react";
import { CollectionSlugView } from "@/components/workspace/kind-page-views";

export const dynamic = "force-dynamic";

export default async function SystemDesignPlaylistDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  return <CollectionSlugView slug={slug} />;
}
