import type { Collection, CollectionKind } from "@/types/database";
import {
  getAllCollectionsWithCounts,
  isYoutubeSeriesCollection,
} from "@/lib/data/queries";

export const SITE_URL =
  process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/$/, "") ||
  "https://codewithspecter.vercel.app";

export const INDEXNOW_KEY = "c8f4e2a91b7d40c58e2a7f91d3b6e042";

export interface TrackConfig {
  slug: string;
  kind: CollectionKind;
  title: string;
  shortTitle: string;
  eyebrow: string;
  metaTitle: string;
  metaDescription: string;
  keywords: string[];
  workspacePath: string;
  ctaLabel: string;
}

export const TRACK_CONFIGS: TrackConfig[] = [
  {
    slug: "java-with-dsa",
    kind: "youtube_series",
    title: "JAVA WITH DSA — YouTube Series",
    shortTitle: "JAVA WITH DSA",
    eyebrow: "YouTube Course · @HeyNagaraju",
    metaTitle: "JAVA WITH DSA — YouTube Course Notes & Practice | CodeWithSpecter",
    metaDescription:
      "Follow JAVA WITH DSA by Nagaraju (@HeyNagaraju) on CodeWithSpecter — structured module topics, Google Drive notes links, practice links, and 24/7 progress tracking.",
    keywords: [
      "JAVA WITH DSA",
      "CodeWithSpecter Java",
      "Code With Specter Java",
      "HeyNagaraju Java Course",
      "Nagaraju Java DSA Telugu",
    ],
    workspacePath: "/preparation/youtube-series",
    ctaLabel: "Open JAVA WITH DSA Tracker",
  },
  {
    slug: "dsa-sheets",
    kind: "dsa_sheet",
    title: "Curated DSA Sheets",
    shortTitle: "DSA Sheets",
    eyebrow: "Complete Problem Sets",
    metaTitle: "DSA Sheets — Striver A2Z, Love Babbar & Neetcode 150 | CodeWithSpecter",
    metaDescription:
      "Practice Striver's A2Z DSA Sheet, Love Babbar, Shradha Didi, Rohit Negi, Arsh Goyal, Fraz, and Neetcode 150 on CodeWithSpecter (Code With Specter by Nagaraju).",
    keywords: [
      "DSA Sheets",
      "Striver A2Z DSA Sheet",
      "Love Babbar DSA Sheet",
      "Neetcode 150",
      "CodeWithSpecter DSA Sheets",
    ],
    workspacePath: "/preparation/dsa-sheets",
    ctaLabel: "Open Interactive DSA Sheets",
  },
  {
    slug: "20-essential-dsa-patterns",
    kind: "dsa_pattern",
    title: "20 Essential DSA Patterns",
    shortTitle: "20 DSA Patterns",
    eyebrow: "Pattern-First Interview Prep",
    metaTitle: "20 Essential DSA Patterns — Coding Patterns Sheet | CodeWithSpecter",
    metaDescription:
      "Master 20 essential DSA patterns — Sliding Window, Two Pointers, Binary Search, Trees, Graphs & DP on CodeWithSpecter by Nagaraju (@HeyNagaraju).",
    keywords: [
      "20 Essential DSA Patterns",
      "DSA Patterns",
      "Sliding Window Two Pointers",
      "CodeWithSpecter Patterns",
    ],
    workspacePath: "/preparation/20-essential-dsa-patterns",
    ctaLabel: "Open 20 DSA Patterns Sheet",
  },
  {
    slug: "package-wise-dsa",
    kind: "package_dsa",
    title: "Package Wise DSA Sheet",
    shortTitle: "Package Wise DSA",
    eyebrow: "Tiered Placement Roadmap",
    metaTitle: "Package Wise DSA Sheet — Tiered Interview Prep | CodeWithSpecter",
    metaDescription:
      "Structured DSA interview questions grouped cleanly by target readiness tiers on CodeWithSpecter (Code With Specter by Nagaraju).",
    keywords: [
      "Package Wise DSA",
      "Package Wise DSA Sheet",
      "Placement DSA Questions",
      "CodeWithSpecter Package Wise",
    ],
    workspacePath: "/preparation/package-wise-dsa-sheet",
    ctaLabel: "Open Package Wise DSA",
  },
  {
    slug: "sql-sheet",
    kind: "sql_sheet",
    title: "SQL Practice Sheet",
    shortTitle: "SQL Sheet",
    eyebrow: "Queries, JOINs & Window Functions",
    metaTitle: "SQL Sheet — Interview Queries & Practice Drills | CodeWithSpecter",
    metaDescription:
      "Master SELECT, JOINs, aggregations, subqueries, and window functions with the structured SQL Sheet on CodeWithSpecter by Nagaraju (@HeyNagaraju).",
    keywords: [
      "SQL Sheet",
      "SQL Interview Questions",
      "SQL Window Functions",
      "CodeWithSpecter SQL",
    ],
    workspacePath: "/preparation/sql-sheet",
    ctaLabel: "Open SQL Practice Sheet",
  },
];

export function getTrackBySlug(slug: string): TrackConfig | undefined {
  return TRACK_CONFIGS.find((t) => t.slug === slug);
}

export function getTrackForCollection(
  c: Pick<Collection, "kind" | "sub_category">
): TrackConfig {
  if (isYoutubeSeriesCollection(c)) return TRACK_CONFIGS[0];
  return (
    TRACK_CONFIGS.find((t) => t.kind === c.kind) ?? TRACK_CONFIGS[1]
  );
}

export function getWorkspaceHrefForCollection(
  c: Pick<Collection, "slug" | "kind" | "sub_category">
): string {
  const track = getTrackForCollection(c);
  return `${track.workspacePath}/${c.slug}`;
}

export async function getCollectionsByTrackSlug(trackSlug: string) {
  const track = getTrackBySlug(trackSlug);
  if (!track) return [];
  const all = await getAllCollectionsWithCounts();
  return all.filter((c) => getTrackForCollection(c).slug === track.slug);
}

export function buildBreadcrumbJsonLd(
  items: { name: string; path: string }[]
) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, idx) => ({
      "@type": "ListItem",
      position: idx + 1,
      name: item.name,
      item: item.path === "/" ? SITE_URL : `${SITE_URL}${item.path}`,
    })),
  };
}
