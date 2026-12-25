import React from "react";
import { getCurrentSessionUser } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";
import {
  getCompilerCatalog,
  getWorkspaceItemById,
  isYoutubeSeriesCollection,
} from "@/lib/data/queries";
import { CompilerWorkspace } from "@/components/compiler/compiler-workspace";

export const dynamic = "force-dynamic";

export default async function OnlineCompilerPage({
  searchParams,
}: {
  searchParams: Promise<{ item?: string; mode?: string }>;
}) {
  const params = await searchParams;
  const [{ user }, { collections, sections, items }] = await Promise.all([
    getCurrentSessionUser(),
    getCompilerCatalog(),
  ]);

  const isFreeMode = params.mode === "free";
  let selectedItem = null;
  let selectedCol = collections[0] ?? null;

  if (!isFreeMode) {
    const targetItemId = params.item || items[0]?.id || "";
    if (targetItemId) {
      const { item, collection } = await getWorkspaceItemById(targetItemId);
      if (item && collection && isYoutubeSeriesCollection(collection)) {
        selectedItem = item;
        selectedCol = collection;
      } else if (items[0]?.id) {
        const fallback = await getWorkspaceItemById(items[0].id);
        selectedItem = fallback.item;
        selectedCol = fallback.collection ?? selectedCol;
      }
    }
  }

  let initialProgress = null;
  if (user && selectedItem) {
    const supabase = await createClient();
    if (supabase) {
      const { data } = await supabase
        .from("user_item_progress")
        .select("*")
        .eq("user_id", user.id)
        .eq("item_id", selectedItem.id)
        .maybeSingle();
      initialProgress = data ?? null;
    }
  }

  return (
    <CompilerWorkspace
      collections={collections}
      sections={sections}
      catalog={items}
      initialItem={selectedItem}
      initialCollection={selectedCol}
      initialProgress={initialProgress}
      initialMode={isFreeMode || !selectedItem ? "free" : "series"}
    />
  );
}
