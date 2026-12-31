import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, BookOpen } from "lucide-react";
import { getAllCollectionsWithCounts, getHomePageData } from "@/lib/data/queries";
import {
  buildBreadcrumbJsonLd,
  getTrackForCollection,
  SITE_URL,
  TRACK_CONFIGS,
} from "@/lib/seo/catalog";
import {
  JsonLdScript,
  PublicPageShell,
} from "@/components/marketing/public-course-views";

export const revalidate = 300;

export const metadata: Metadata = {
  title: "JAVA WITH DSA, DSA Sheets & SQL Course Catalog",
  description:
    "Browse all CodeWithSpecter (Code With Specter by Nagaraju @HeyNagaraju) tracks: JAVA WITH DSA YouTube series, Striver A2Z, Love Babbar, Neetcode 150, 20 DSA Patterns, Package Wise DSA & SQL Sheet.",
  keywords: [
    "CodeWithSpecter Courses",
    "Code With Specter",
    "Specter Code With Nagaraju",
    "JAVA WITH DSA",
    "DSA Sheets",
    "20 DSA Patterns",
    "Package Wise DSA",
    "SQL Sheet",
    "HeyNagaraju",
  ],
  alternates: { canonical: "/courses" },
  openGraph: {
    url: `${SITE_URL}/courses`,
    title: "CodeWithSpecter Course & DSA Sheet Catalog (@HeyNagaraju)",
    description:
      "Public overview of JAVA WITH DSA, Curated DSA Sheets, 20 Essential DSA Patterns, Package Wise DSA, and SQL Sheet.",
  },
};

export default async function CoursesCatalogPage() {
  const [{ settings }, collections] = await Promise.all([
    getHomePageData(),
    getAllCollectionsWithCounts(),
  ]);

  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "CollectionPage",
        "@id": `${SITE_URL}/courses#page`,
        url: `${SITE_URL}/courses`,
        name: "CodeWithSpecter Courses & DSA Sheets Catalog",
        description:
          "Structured Java, DSA, Patterns & SQL catalog created by Nagaraju (@HeyNagaraju).",
      },
      {
        "@type": "ItemList",
        itemListElement: TRACK_CONFIGS.map((track, idx) => ({
          "@type": "ListItem",
          position: idx + 1,
          name: track.title,
          url: `${SITE_URL}/courses/${track.slug}`,
        })),
      },
      buildBreadcrumbJsonLd([
        { name: "Home", path: "/" },
        { name: "Courses", path: "/courses" },
      ]),
    ],
  };

  return (
    <PublicPageShell
      settings={settings}
      breadcrumbs={[
        { name: "Home", href: "/" },
        { name: "Courses & Sheets", href: "/courses" },
      ]}
    >
      <JsonLdScript data={jsonLd} />

      <div className="max-w-3xl space-y-4 mb-12">
        <span className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full border border-[#6C47FF]/30 bg-[#6C47FF]/10 text-[#6C47FF] text-xs font-bold uppercase tracking-wider">
          <BookOpen className="w-3.5 h-3.5" />
          <span>CodeWithSpecter · Code With Nagaraju</span>
        </span>
        <h1 className="font-lexend font-bold text-3xl sm:text-4xl md:text-5xl tracking-tight">
          JAVA WITH DSA &amp; Curated Practice Sheets
        </h1>
        <p className="text-sm sm:text-base text-zinc-600 dark:text-zinc-400 leading-relaxed">
          Explore every public syllabus and problem roadmap available on{" "}
          <strong>CodeWithSpecter</strong> (<strong>Code With Specter</strong>)
          by <strong>Nagaraju (@HeyNagaraju)</strong>. Preview topics freely,
          then sign in to save your solved progress and Drive Notes 24/7.
        </p>
      </div>

      <section className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 mb-14">
        {TRACK_CONFIGS.map((track) => {
          const matching = collections.filter(
            (c) => getTrackForCollection(c).slug === track.slug
          );
          const totalItems = matching.reduce(
            (acc, c) => acc + (c.item_count || 0),
            0
          );
          return (
            <Link
              key={track.slug}
              href={`/courses/${track.slug}`}
              className="group rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50/70 dark:bg-zinc-950 p-6 flex flex-col justify-between hover:border-[#6C47FF] transition-colors"
            >
              <div>
                <span className="text-[11px] font-bold uppercase tracking-wider text-[#FF6000]">
                  {track.eyebrow}
                </span>
                <h2 className="font-lexend font-bold text-xl mt-2 group-hover:text-[#6C47FF] transition-colors">
                  {track.title}
                </h2>
                <p className="text-xs sm:text-sm text-zinc-600 dark:text-zinc-400 mt-2 leading-relaxed">
                  {track.metaDescription}
                </p>
              </div>
              <div className="mt-5 pt-3 border-t border-zinc-200/80 dark:border-zinc-800/80 flex items-center justify-between text-xs font-semibold">
                <span className="text-zinc-500">
                  {matching.length} {matching.length === 1 ? "Track" : "Sheets"} ·{" "}
                  {totalItems} Topics
                </span>
                <span className="inline-flex items-center gap-1 text-[#6C47FF]">
                  <span>Browse</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </span>
              </div>
            </Link>
          );
        })}
      </section>

      <section className="space-y-4">
        <h2 className="font-lexend font-bold text-2xl">
          All Public Sheets &amp; Series ({collections.length})
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {collections.map((col) => {
            const track = getTrackForCollection(col);
            return (
              <Link
                key={col.id}
                href={`/courses/sheet/${col.slug}`}
                className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 px-5 py-4 flex items-center justify-between gap-4 hover:border-[#FF6000] transition-colors"
              >
                <div className="min-w-0">
                  <div className="text-[11px] font-bold uppercase tracking-wider text-zinc-500">
                    {track.shortTitle}
                  </div>
                  <div className="font-lexend font-bold text-base truncate mt-0.5">
                    {col.title}
                  </div>
                </div>
                <div className="flex items-center gap-3 shrink-0 text-xs font-mono">
                  <span className="px-2.5 py-1 rounded-full bg-zinc-100 dark:bg-zinc-900 text-zinc-700 dark:text-zinc-300">
                    {col.item_count} items
                  </span>
                  <ArrowRight className="w-4 h-4 text-[#FF6000]" />
                </div>
              </Link>
            );
          })}
        </div>
      </section>
    </PublicPageShell>
  );
}
