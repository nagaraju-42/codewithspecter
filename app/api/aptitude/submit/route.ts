import { NextResponse } from "next/server";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { getCurrentSessionUser } from "@/lib/auth/session";

const submitSchema = z.object({
  testId: z.string().uuid(),
  answers: z.record(z.string(), z.number().int()),
  markedIds: z.array(z.string()).default([]),
  bookmarkedIds: z.array(z.string()).default([]),
  timeSpentSeconds: z.number().int().min(0).default(0),
});

export async function POST(request: Request) {
  const { user } = await getCurrentSessionUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const supabase = await createClient();
  if (!supabase) {
    return NextResponse.json({ error: "Supabase not configured" }, { status: 503 });
  }

  const body = await request.json().catch(() => null);
  const parsed = submitSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid test submission" }, { status: 400 });
  }

  const { testId, answers, markedIds, bookmarkedIds, timeSpentSeconds } = parsed.data;

  const { data: questions, error: qErr } = await supabase
    .from("aptitude_questions")
    .select("id, correct_index, marks")
    .eq("test_id", testId);

  if (qErr) return NextResponse.json({ error: qErr.message }, { status: 500 });

  let score = 0;
  let maxScore = 0;
  for (const q of questions ?? []) {
    const m = Number(q.marks ?? 1);
    maxScore += m;
    if (answers[q.id] === q.correct_index) {
      score += m;
    }
  }

  const { data, error } = await supabase
    .from("aptitude_attempts")
    .insert({
      user_id: user.id,
      test_id: testId,
      answers,
      marked_ids: markedIds,
      bookmarked_ids: bookmarkedIds,
      score,
      max_score: maxScore,
      time_spent_seconds: timeSpentSeconds,
    })
    .select()
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ attempt: data });
}
