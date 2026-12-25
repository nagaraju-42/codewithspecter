import { createClient } from "@/lib/supabase/server";
import {
  DEFAULT_FAQ_ITEMS,
  DEFAULT_FEATURE_ITEMS,
  DEFAULT_MARQUEE_ITEMS,
  DEFAULT_SITE_SETTINGS,
} from "./defaults";
import type {
  Collection,
  CollectionKind,
  CollectionSection,
  HomeShowcaseItem,
  SiteSettings,
  UserItemProgress,
  WorkspaceItem,
} from "@/types/database";

export async function getHomePageData(): Promise<{
  settings: SiteSettings;
  features: HomeShowcaseItem[];
  marquee: HomeShowcaseItem[];
  faqs: HomeShowcaseItem[];
}> {
  const supabase = await createClient();
  if (!supabase) {
    return {
      settings: DEFAULT_SITE_SETTINGS,
      features: DEFAULT_FEATURE_ITEMS,
      marquee: DEFAULT_MARQUEE_ITEMS,
      faqs: DEFAULT_FAQ_ITEMS,
    };
  }

  try {
    const [{ data: settingsRow }, { data: showcaseRows }] = await Promise.all([
      supabase.from("site_settings").select("*").eq("id", "default").maybeSingle(),
      supabase
        .from("home_showcase_items")
        .select("*")
        .eq("is_published", true)
        .order("sort_order", { ascending: true }),
    ]);

    const rows = (showcaseRows ?? []) as HomeShowcaseItem[];
    const features = rows.filter((r) => r.block_type === "feature");
    const marquee = rows.filter((r) => r.block_type === "marquee");
    const faqs = rows.filter((r) => r.block_type === "faq");

    return {
      settings: (settingsRow as SiteSettings | null) ?? DEFAULT_SITE_SETTINGS,
      features: features.length > 0 ? features : DEFAULT_FEATURE_ITEMS,
      marquee: marquee.length > 0 ? marquee : DEFAULT_MARQUEE_ITEMS,
      faqs: faqs.length > 0 ? faqs : DEFAULT_FAQ_ITEMS,
    };
  } catch {
    return {
      settings: DEFAULT_SITE_SETTINGS,
      features: DEFAULT_FEATURE_ITEMS,
      marquee: DEFAULT_MARQUEE_ITEMS,
      faqs: DEFAULT_FAQ_ITEMS,
    };
  }
}

export async function getCollectionsByKind(
  kind: CollectionKind | CollectionKind[]
): Promise<(Collection & { item_count: number })[]> {
  const supabase = await createClient();
  if (!supabase) return [];

  try {
    const kinds = Array.isArray(kind) ? kind : [kind];
    const { data: collections } = await supabase
      .from("collections")
      .select("*")
      .in("kind", kinds)
      .eq("is_published", true)
      .order("sort_order", { ascending: true })
      .order("created_at", { ascending: false });

    const list = (collections ?? []) as Collection[];
    if (list.length === 0) return [];

    const ids = list.map((c) => c.id);
    const { data: itemRows } = await supabase
      .from("items")
      .select("id, collection_id")
      .in("collection_id", ids)
      .eq("is_published", true);

    const counts = new Map<string, number>();
    for (const row of itemRows ?? []) {
      const cid = String(row.collection_id);
      counts.set(cid, (counts.get(cid) ?? 0) + 1);
    }

    return list.map((c) => ({ ...c, item_count: counts.get(c.id) ?? 0 }));
  } catch {
    return [];
  }
}

export async function getCollectionDetail(slug: string): Promise<{
  collection: Collection | null;
  sections: CollectionSection[];
  items: WorkspaceItem[];
}> {
  const supabase = await createClient();
  if (!supabase) return { collection: null, sections: [], items: [] };

  try {
    const { data: collection } = await supabase
      .from("collections")
      .select("*")
      .eq("slug", slug)
      .maybeSingle();

    if (!collection) return { collection: null, sections: [], items: [] };

    const [{ data: sections }, { data: items }] = await Promise.all([
      supabase
        .from("collection_sections")
        .select("*")
        .eq("collection_id", collection.id)
        .order("sort_order", { ascending: true }),
      supabase
        .from("items")
        .select("*")
        .eq("collection_id", collection.id)
        .eq("is_published", true)
        .order("sort_order", { ascending: true })
        .order("created_at", { ascending: true }),
    ]);

    return {
      collection: collection as Collection,
      sections: (sections ?? []) as CollectionSection[],
      items: (items ?? []) as WorkspaceItem[],
    };
  } catch {
    return { collection: null, sections: [], items: [] };
  }
}

export async function getUserProgressMap(
  userId: string
): Promise<Record<string, UserItemProgress>> {
  const supabase = await createClient();
  if (!supabase) return {};

  try {
    const { data } = await supabase
      .from("user_item_progress")
      .select("*")
      .eq("user_id", userId);

    const map: Record<string, UserItemProgress> = {};
    for (const row of (data ?? []) as UserItemProgress[]) {
      map[row.item_id] = row;
    }
    return map;
  } catch {
    return {};
  }
}
