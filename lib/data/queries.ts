import { unstable_cache } from "next/cache";
import { createClient as createSupabaseJs } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { getSupabaseEnv } from "@/lib/supabase/env";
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

// Stateless client (zero cookies) so Next.js unstable_cache can cache public/curriculum reads cleanly.
function getCachedReaderClient() {
  const admin = createAdminClient();
  if (admin) return admin;
  const { url, key, isConfigured } = getSupabaseEnv();
  if (!isConfigured) return null;
  return createSupabaseJs(url, key, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
}

export function isYoutubeSeriesCollection(
  c: Pick<Collection, "kind" | "sub_category">
): boolean {
  return c.kind === "youtube_series" || c.sub_category === "youtube_series";
}

export const getHomePageData = unstable_cache(
  async (): Promise<{
    settings: SiteSettings;
    features: HomeShowcaseItem[];
    marquee: HomeShowcaseItem[];
    faqs: HomeShowcaseItem[];
  }> => {
    const db = getCachedReaderClient();
    if (!db) {
      return {
        settings: DEFAULT_SITE_SETTINGS,
        features: DEFAULT_FEATURE_ITEMS,
        marquee: DEFAULT_MARQUEE_ITEMS,
        faqs: DEFAULT_FAQ_ITEMS,
      };
    }

    try {
      const [{ data: settingsRow }, { data: showcaseRows }] = await Promise.all([
        db.from("site_settings").select("*").eq("id", "default").maybeSingle(),
        db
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
  },
  ["cws-home-data-v1"],
  { revalidate: 120, tags: ["cws-home"] }
);

export const getSidebarNavData = unstable_cache(
  async (): Promise<{
    dsaSheetsNav: { slug: string; title: string }[];
    youtubeSeriesNav: { slug: string; title: string }[];
  }> => {
    const db = getCachedReaderClient();
    if (!db) return { dsaSheetsNav: [], youtubeSeriesNav: [] };

    try {
      const { data } = await db
        .from("collections")
        .select("slug, title, kind, sub_category")
        .in("kind", ["dsa_sheet", "youtube_series"])
        .eq("is_published", true)
        .order("sort_order", { ascending: true })
        .order("created_at", { ascending: false });

      const rows = (data ?? []) as Pick<
        Collection,
        "slug" | "title" | "kind" | "sub_category"
      >[];

      return {
        dsaSheetsNav: rows
          .filter((r) => !isYoutubeSeriesCollection(r))
          .map((r) => ({ slug: r.slug, title: r.title })),
        youtubeSeriesNav: rows
          .filter((r) => isYoutubeSeriesCollection(r))
          .map((r) => ({ slug: r.slug, title: r.title })),
      };
    } catch {
      return { dsaSheetsNav: [], youtubeSeriesNav: [] };
    }
  },
  ["cws-sidebar-nav-v1"],
  { revalidate: 120, tags: ["cws-catalog"] }
);

const getAllCollectionsWithCountsCached = unstable_cache(
  async (): Promise<(Collection & { item_count: number })[]> => {
    const db = getCachedReaderClient();
    if (!db) return [];

    try {
      const { data: collections } = await db
        .from("collections")
        .select("*")
        .eq("is_published", true)
        .order("sort_order", { ascending: true })
        .order("created_at", { ascending: false });

      const list = (collections ?? []) as Collection[];
      if (list.length === 0) return [];

      const countsList = await Promise.all(
        list.map(async (c) => {
          const { count } = await db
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
  },
  ["cws-all-collections-counts-v1"],
  { revalidate: 120, tags: ["cws-catalog"] }
);

export async function getAllCollectionsWithCounts(): Promise<
  (Collection & { item_count: number })[]
> {
  return getAllCollectionsWithCountsCached();
}

export async function getCollectionsByKind(
  kind: CollectionKind | CollectionKind[]
): Promise<(Collection & { item_count: number })[]> {
  const reqKinds = Array.isArray(kind) ? kind : [kind];
  const wantsYoutube = reqKinds.includes("youtube_series");
  const wantsDsaSheet = reqKinds.includes("dsa_sheet");

  const all = await getAllCollectionsWithCountsCached();
  return all.filter((c) => {
    const isYt = isYoutubeSeriesCollection(c);
    if (isYt) return wantsYoutube;
    if (c.kind === "dsa_sheet") return wantsDsaSheet;
    return reqKinds.includes(c.kind);
  });
}

export async function getYoutubeSeriesCollections(): Promise<
  (Collection & { item_count: number })[]
> {
  return getCollectionsByKind("youtube_series");
}

export const getCollectionDetail = unstable_cache(
  async (
    slug: string
  ): Promise<{
    collection: Collection | null;
    sections: CollectionSection[];
    items: WorkspaceItem[];
  }> => {
    const db = getCachedReaderClient();
    if (!db || !slug) return { collection: null, sections: [], items: [] };

    try {
      const { data: collection } = await db
        .from("collections")
        .select("*")
        .eq("slug", slug)
        .maybeSingle();

      if (!collection) return { collection: null, sections: [], items: [] };

      const [secRes, firstItemsRes] = await Promise.all([
        db
          .from("collection_sections")
          .select("*")
          .eq("collection_id", collection.id)
          .order("sort_order", { ascending: true })
          .range(0, 999),
        db
          .from("items")
          .select("*")
          .eq("collection_id", collection.id)
          .eq("is_published", true)
          .order("sort_order", { ascending: true })
          .order("created_at", { ascending: true })
          .range(0, 999),
      ]);

      const sections = (secRes.data ?? []) as CollectionSection[];
      const items = (firstItemsRes.data ?? []) as WorkspaceItem[];

      // Only paginate further if > 1000 items exist in one collection
      if (items.length === 1000) {
        for (let from = 1000; ; from += 1000) {
          const { data: batch } = await db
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
      }

      return {
        collection: collection as Collection,
        sections,
        items,
      };
    } catch {
      return { collection: null, sections: [], items: [] };
    }
  },
  ["cws-collection-detail-v1"],
  { revalidate: 120, tags: ["cws-catalog"] }
);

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
  sections: CollectionSection[];
  items: CompilerProblemSummary[];
}> {
  const db = getCachedReaderClient();
  if (!db) return { collections: [], sections: [], items: [] };

  try {
    const { data: cols } = await db
      .from("collections")
      .select("*")
      .in("kind", ["dsa_sheet", "youtube_series"])
      .eq("is_published", true)
      .order("sort_order", { ascending: true });

    const collections = ((cols ?? []) as Collection[]).filter((c) =>
      isYoutubeSeriesCollection(c)
    );
    if (collections.length === 0) {
      return { collections: [], sections: [], items: [] };
    }

    const colIds = collections.map((c) => c.id);

    const { data: secRows } = await db
      .from("collection_sections")
      .select("*")
      .in("collection_id", colIds)
      .order("sort_order", { ascending: true });
    const sections = (secRows ?? []) as CollectionSection[];

    const items: CompilerProblemSummary[] = [];
    for (let from = 0; ; from += 1000) {
      const { data: batch } = await db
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

    return { collections, sections, items };
  } catch {
    return { collections: [], sections: [], items: [] };
  }
}

export async function getWorkspaceItemById(itemId: string): Promise<{
  item: WorkspaceItem | null;
  collection: Collection | null;
}> {
  const db = getCachedReaderClient();
  if (!db || !itemId) return { item: null, collection: null };

  try {
    const { data: item } = await db
      .from("items")
      .select("*")
      .eq("id", itemId)
      .maybeSingle();

    if (!item) return { item: null, collection: null };

    const { data: collection } = await db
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
        .select("item_id, is_completed, is_bookmarked, personal_note, completed_at")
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
