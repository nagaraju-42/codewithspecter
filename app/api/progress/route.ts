import { NextResponse } from "next/server";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { getCurrentSessionUser } from "@/lib/auth/session";

const progressSchema = z.object({
  itemId: z.string().uuid(),
  isCompleted: z.boolean().optional(),
  isBookmarked: z.boolean().optional(),
  personalNote: z.string().max(10000).optional(),
});

export async function POST(request: Request) {
  const { user } = await getCurrentSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const supabase = await createClient();
  if (!supabase) {
    return NextResponse.json({ error: "Supabase not configured" }, { status: 503 });
  }

  const body = await request.json().catch(() => null);
  const parsed = progressSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid payload" }, { status: 400 });
  }

  const { itemId, isCompleted, isBookmarked, personalNote } = parsed.data;

  const { data: existing } = await supabase
    .from("user_item_progress")
    .select("*")
    .eq("user_id", user.id)
    .eq("item_id", itemId)
    .maybeSingle();

  const nextCompleted =
    typeof isCompleted === "boolean" ? isCompleted : existing?.is_completed ?? false;
  const nextBookmarked =
    typeof isBookmarked === "boolean" ? isBookmarked : existing?.is_bookmarked ?? false;
  const nextNote =
    typeof personalNote === "string" ? personalNote : existing?.personal_note ?? "";

  const completedAt = nextCompleted
    ? existing?.completed_at ?? new Date().toISOString()
    : null;

  const { data, error } = await supabase
    .from("user_item_progress")
    .upsert(
      {
        user_id: user.id,
        item_id: itemId,
        is_completed: nextCompleted,
        is_bookmarked: nextBookmarked,
        personal_note: nextNote,
        completed_at: completedAt,
        updated_at: new Date().toISOString(),
      },
      { onConflict: "user_id,item_id" }
    )
    .select()
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ progress: data });
}
