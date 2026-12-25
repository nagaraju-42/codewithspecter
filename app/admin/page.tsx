import React from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ShieldAlert } from "lucide-react";
import { getCurrentSessionUser } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { DEFAULT_SITE_SETTINGS } from "@/lib/data/defaults";
import { AdminDashboard } from "@/components/admin/admin-dashboard";
import type {
  Collection,
  CollectionSection,
  HomeShowcaseItem,
  SiteSettings,
  WorkspaceItem,
} from "@/types/database";

export const dynamic = "force-dynamic";

export default async function AdminPage({
  searchParams,
}: {
  searchParams: Promise<{ collection?: string }>;
}) {
  const params = await searchParams;
  const { user } = await getCurrentSessionUser();
  if (!user) {
    redirect("/signin?callbackUrl=/admin");
  }

  if (!user.isAdmin) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-white dark:bg-black text-black dark:text-white px-6">
        <div className="max-w-md w-full rounded-3xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 p-8 text-center space-y-4">
          <ShieldAlert className="w-10 h-10 text-red-500 mx-auto" />
          <h1 className="text-xl font-bold">Admin Access Restricted</h1>
          <p className="text-xs text-zinc-500 leading-relaxed">
            Signed in as <code>{user.email}</code>. Only allowlisted Admin Google
            accounts (`ADMIN_EMAILS` / `app_metadata.role = &apos;admin&apos;`) can
            open the CodeWithSpecter CMS.
          </p>
          <Link
            href="/preparation"
            className="inline-block px-5 py-2.5 rounded-full bg-black dark:bg-white text-white dark:text-black text-xs font-bold"
          >
            Return to Workspace
          </Link>
        </div>
      </div>
    );
  }

  const db = createAdminClient() ?? (await createClient());
  if (!db) {
    return (
      <AdminDashboard
        adminEmail={user.email}
        initialCollectionId={params.collection}
        initialSettings={DEFAULT_SITE_SETTINGS}
        initialShowcase={[]}
        initialCollections={[]}
        initialSections={[]}
        initialItems={[]}
      />
    );
  }

  const [
    { data: settingsRow },
    { data: showcaseRows },
    { data: collectionRows },
  ] = await Promise.all([
    db.from("site_settings").select("*").eq("id", "default").maybeSingle(),
    db.from("home_showcase_items").select("*").order("sort_order"),
    db
      .from("collections")
      .select("*")
      .in("kind", ["dsa_sheet", "dsa_pattern", "package_dsa", "sql_sheet"])
      .order("sort_order"),
  ]);

  const sectionRows: CollectionSection[] = [];
  for (let from = 0; ; from += 1000) {
    const { data: batch } = await db
      .from("collection_sections")
      .select("*")
      .order("sort_order")
      .range(from, from + 999);
    const rows = (batch ?? []) as CollectionSection[];
    sectionRows.push(...rows);
    if (rows.length < 1000) break;
  }

  const itemRows: WorkspaceItem[] = [];
  for (let from = 0; ; from += 1000) {
    const { data: batch } = await db
      .from("items")
      .select("*")
      .order("sort_order")
      .order("created_at", { ascending: false })
      .range(from, from + 999);
    const rows = (batch ?? []) as WorkspaceItem[];
    itemRows.push(...rows);
    if (rows.length < 1000) break;
  }

  return (
    <AdminDashboard
      adminEmail={user.email}
      initialCollectionId={params.collection}
      initialSettings={(settingsRow as SiteSettings | null) ?? DEFAULT_SITE_SETTINGS}
      initialShowcase={(showcaseRows ?? []) as HomeShowcaseItem[]}
      initialCollections={(collectionRows ?? []) as Collection[]}
      initialSections={sectionRows}
      initialItems={itemRows}
    />
  );
}
