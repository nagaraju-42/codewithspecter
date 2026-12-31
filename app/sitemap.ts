import type { MetadataRoute } from "next";
import { getAllCollectionsWithCounts } from "@/lib/data/queries";
import { SITE_URL, TRACK_CONFIGS } from "@/lib/seo/catalog";

export const revalidate = 300;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const now = new Date();
  const collections = await getAllCollectionsWithCounts();

  const staticEntries: MetadataRoute.Sitemap = [
    {
      url: SITE_URL,
      lastModified: now,
      changeFrequency: "daily",
      priority: 1.0,
    },
    {
      url: `${SITE_URL}/courses`,
      lastModified: now,
      changeFrequency: "daily",
      priority: 0.95,
    },
    {
      url: `${SITE_URL}/about`,
      lastModified: now,
      changeFrequency: "weekly",
      priority: 0.85,
    },
    {
      url: `${SITE_URL}/signin`,
      lastModified: now,
      changeFrequency: "monthly",
      priority: 0.4,
    },
  ];

  const trackEntries: MetadataRoute.Sitemap = TRACK_CONFIGS.map((track) => ({
    url: `${SITE_URL}/courses/${track.slug}`,
    lastModified: now,
    changeFrequency: "daily",
    priority: 0.9,
  }));

  const sheetEntries: MetadataRoute.Sitemap = collections.map((col) => ({
    url: `${SITE_URL}/courses/sheet/${col.slug}`,
    lastModified: col.updated_at ? new Date(col.updated_at) : now,
    changeFrequency: "weekly",
    priority: 0.85,
  }));

  return [...staticEntries, ...trackEntries, ...sheetEntries];
}
