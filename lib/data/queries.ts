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

    const countsList = await Promise.all(
      list.map(async (c) => {
        const { count } = await supabase
          .from("items")
          .select("*", { count: "exact", head: true })
          .eq("collection_id", c.id)
          .eq("is_published", true);
        return [c.id, count ?? 0] as const;
      })
    );
    const counts = new Map<string, number>(countsList);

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

    const sections: CollectionSection[] = [];
    for (let from = 0; ; from += 1000) {
      const { data: batch } = await supabase
        .from("collection_sections")
        .select("*")
        .eq("collection_id", collection.id)
        .order("sort_order", { ascending: true })
        .range(from, from + 999);
      const rows = (batch ?? []) as CollectionSection[];
      sections.push(...rows);
      if (rows.length < 1000) break;
    }

    const items: WorkspaceItem[] = [];
    for (let from = 0; ; from += 1000) {
      const { data: batch } = await supabase
        .from("items")
        .select("*")
        .eq("collection_id", collection.id)
        .eq("is_published", true)
        .order("sort_order", { ascending: true })
        .order("created_at", { ascending: true })
        .range(from, from + 999);
      const rows = (batch ?? []) as WorkspaceItem[];
      items.push(...rows);
      if (rows.length < 1000) break;
    }

    return {
      collection: collection as Collection,
      sections,
      items,
    };
  } catch {
    return { collection: null, sections: [], items: [] };
  }
}

export interface CompilerProblemSummary {
  id: string;
  collection_id: string;
  section_id: string | null;
  title: string;
  episode_label: string;
  difficulty: WorkspaceItem["difficulty"];
  code_language: string;
  package_tier: string;
  tags: string[];
  sort_order: number;
}

export async function getCompilerCatalog(): Promise<{
  collections: Collection[];
  items: CompilerProblemSummary[];
}> {
  const supabase = await createClient();
  if (!supabase) return { collections: [], items: [] };

  try {
    const { data: cols } = await supabase
      .from("collections")
      .select("*")
      .in("kind", ["dsa_sheet", "dsa_pattern", "package_dsa", "sql_sheet"])
      .eq("is_published", true)
      .order("sort_order", { ascending: true });

    const collections = (cols ?? []) as Collection[];
    if (collections.length === 0) return { collections: [], items: [] };

    const colIds = collections.map((c) => c.id);
    const items: CompilerProblemSummary[] = [];

    for (let from = 0; ; from += 1000) {
      const { data: batch } = await supabase
        .from("items")
        .select(
          "id, collection_id, section_id, title, episode_label, difficulty, code_language, package_tier, tags, sort_order"
        )
        .in("collection_id", colIds)
        .eq("is_published", true)
        .order("sort_order", { ascending: true })
        .range(from, from + 999);

      const rows = (batch ?? []) as CompilerProblemSummary[];
      items.push(...rows);
      if (rows.length < 1000) break;
    }

    return { collections, items };
  } catch {
    return { collections: [], items: [] };
  }
}

export async function getWorkspaceItemById(itemId: string): Promise<{
  item: WorkspaceItem | null;
  collection: Collection | null;
}> {
  const supabase = await createClient();
  if (!supabase || !itemId) return { item: null, collection: null };

  try {
    const { data: item } = await supabase
      .from("items")
      .select("*")
      .eq("id", itemId)
      .maybeSingle();

    if (!item) return { item: null, collection: null };

    const { data: collection } = await supabase
      .from("collections")
      .select("*")
      .eq("id", item.collection_id)
      .maybeSingle();

    return {
      item: item as WorkspaceItem,
      collection: (collection as Collection | null) ?? null,
    };
  } catch {
    return { item: null, collection: null };
  }
}

export async function getUserProgressMap(
  userId: string
): Promise<Record<string, UserItemProgress>> {
  const supabase = await createClient();
  if (!supabase) return {};

  try {
    const map: Record<string, UserItemProgress> = {};
    for (let from = 0; ; from += 1000) {
      const { data } = await supabase
        .from("user_item_progress")
        .select("*")
        .eq("user_id", userId)
        .range(from, from + 999);
      const rows = (data ?? []) as UserItemProgress[];
      for (const row of rows) {
        map[row.item_id] = row;
      }
      if (rows.length < 1000) break;
    }
    return map;
  } catch {
    return {};
  }
}
