import React from "react";
import { getCurrentSessionUser } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";
import { getCompilerCatalog, getWorkspaceItemById } from "@/lib/data/queries";
import { CompilerWorkspace } from "@/components/compiler/compiler-workspace";

export const dynamic = "force-dynamic";

export default async function OnlineCompilerPage({
  searchParams,
}: {
  searchParams: Promise<{ item?: string }>;
}) {
  const params = await searchParams;
  const [{ user }, { collections, items }] = await Promise.all([
    getCurrentSessionUser(),
    getCompilerCatalog(),
  ]);

  const targetItemId = params.item || items[0]?.id || "";
  const { item: selectedItem, collection: selectedCol } = targetItemId
    ? await getWorkspaceItemById(targetItemId)
    : { item: null, collection: collections[0] ?? null };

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
      catalog={items}
      initialItem={selectedItem}
      initialCollection={selectedCol}
      initialProgress={initialProgress}
    />
  );
}
