import { revalidatePath, revalidateTag } from "next/cache";
import { NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentSessionUser } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";

const ALLOWED_TABLES = new Set([
  "site_settings",
  "home_showcase_items",
  "collections",
  "collection_sections",
  "items",
]);

const mutationSchema = z.object({
  table: z.string(),
  action: z.enum(["upsert", "insert_many", "delete"]),
  payload: z.record(z.string(), z.unknown()).optional(),
  rows: z.array(z.record(z.string(), z.unknown())).optional(),
  id: z.string().optional(),
});

async function getAuthorizedDbClient() {
  const { user } = await getCurrentSessionUser();
  if (!user) {
    return { error: NextResponse.json({ error: "Unauthorized" }, { status: 401 }) };
  }
  if (!user.isAdmin) {
    return { error: NextResponse.json({ error: "Forbidden" }, { status: 403 }) };
  }

  const adminClient = createAdminClient();
  const ssrClient = await createClient();
  const db = adminClient ?? ssrClient;
  if (!db) {
    return {
      error: NextResponse.json({ error: "Supabase not configured" }, { status: 503 }),
    };
  }
  return { db };
}

function invalidateCachesForTable(table: string) {
  if (table === "site_settings" || table === "home_showcase_items") {
    revalidateTag("cws-home", "max");
    revalidatePath("/", "layout");
  } else {
    revalidateTag("cws-catalog", "max");
    revalidatePath("/preparation", "layout");
  }
}

export async function POST(request: Request) {
  const auth = await getAuthorizedDbClient();
  if ("error" in auth) return auth.error;

  const body = await request.json().catch(() => null);
  const parsed = mutationSchema.safeParse(body);
  if (!parsed.success || !ALLOWED_TABLES.has(parsed.data.table)) {
    return NextResponse.json({ error: "Invalid table or payload" }, { status: 400 });
  }

  const { table, action, payload, rows, id } = parsed.data;
  const db = auth.db;

  if (action === "upsert" && payload) {
    const { data, error } = await db
      .from(table)
      .upsert(payload)
      .select()
      .single();
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    invalidateCachesForTable(table);
    return NextResponse.json({ data });
  }

  if (action === "insert_many" && rows && rows.length > 0) {
    const { data, error } = await db.from(table).insert(rows).select();
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    invalidateCachesForTable(table);
    return NextResponse.json({ data });
  }

  if (action === "delete" && id) {
    const { error } = await db.from(table).delete().eq("id", id);
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    invalidateCachesForTable(table);
    return NextResponse.json({ ok: true });
  }

  return NextResponse.json({ error: "Unsupported action" }, { status: 400 });
}
