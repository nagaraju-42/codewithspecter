import { NextResponse } from "next/server";
import { getCurrentSessionUser } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";
import { getWorkspaceItemById } from "@/lib/data/queries";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { user } = await getCurrentSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;
  const { item, collection } = await getWorkspaceItemById(id);
  if (!item) {
    return NextResponse.json({ error: "Problem not found" }, { status: 404 });
  }

  const supabase = await createClient();
  let progress = null;
  if (supabase) {
    const { data } = await supabase
      .from("user_item_progress")
      .select("*")
      .eq("user_id", user.id)
      .eq("item_id", id)
      .maybeSingle();
    progress = data ?? null;
  }

  return NextResponse.json({ item, collection, progress });
}
