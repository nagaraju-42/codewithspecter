import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowRight } from "lucide-react";
import { getCollectionDetail, getHomePageData } from "@/lib/data/queries";
import {
  buildBreadcrumbJsonLd,
  getCollectionsByTrackSlug,
  getTrackBySlug,
  SITE_URL,
  TRACK_CONFIGS,
} from "@/lib/seo/catalog";
import {
  JsonLdScript,
  PublicPageShell,
  PublicTopicList,
} from "@/components/marketing/public-course-views";

export const revalidate = 300;

export async function generateStaticParams() {
  return TRACK_CONFIGS.map((t) => ({ track: t.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ track: string }>;
}): Promise<Metadata> {
  const { track: trackSlug } = await params;
  const track = getTrackBySlug(trackSlug);
  if (!track) return { title: "Track Not Found" };

  return {
    title: track.metaTitle,
    description: track.metaDescription,
    keywords: [
      ...track.keywords,
      "CodeWithSpecter",
      "Code With Specter",
      "HeyNagaraju",
    ],
    alternates: { canonical: `/courses/${track.slug}` },
    openGraph: {
      url: `${SITE_URL}/courses/${track.slug}`,
      title: track.metaTitle,
      description: track.metaDescription,
    },
  };
}

export default async function TrackOverviewPage({
  params,
}: {
  params: Promise<{ track: string }>;
}) {
  const { track: trackSlug } = await params;
  const track = getTrackBySlug(trackSlug);
  if (!track) notFound();

  const [{ settings }, collections] = await Promise.all([
    getHomePageData(),
    getCollectionsByTrackSlug(track.slug),
  ]);

  const singleDetail =
    collections.length === 1
      ? await getCollectionDetail(collections[0].slug)
      : null;

  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Course",
        name: track.title,
        description: track.metaDescription,
        provider: {
          "@type": "Organization",
          name: "CodeWithSpecter",
          sameAs: SITE_URL,
        },
        url: `${SITE_URL}/courses/${track.slug}`,
      },
      buildBreadcrumbJsonLd([
        { name: "Home", path: "/" },
        { name: "Courses", path: "/courses" },
        { name: track.shortTitle, path: `/courses/${track.slug}` },
      ]),
    ],
  };

  return (
    <PublicPageShell
      settings={settings}
      breadcrumbs={[
        { name: "Home", href: "/" },
        { name: "Courses", href: "/courses" },
        { name: track.shortTitle, href: `/courses/${track.slug}` },
      ]}
    >
      <JsonLdScript data={jsonLd} />

      <div className="max-w-3xl space-y-4 mb-10">
        <span className="inline-flex text-xs font-bold uppercase tracking-wider text-[#FF6000]">
          {track.eyebrow}
        </span>
        <h1 className="font-lexend font-bold text-3xl sm:text-4xl md:text-5xl tracking-tight">
          {track.title}
        </h1>
        <p className="text-sm sm:text-base text-zinc-600 dark:text-zinc-400 leading-relaxed">
          {track.metaDescription}
        </p>
        <div className="pt-2 flex flex-wrap gap-3">
          <Link
            href={track.workspacePath}
            className="inline-flex items-center gap-2 rounded-full px-6 py-3 text-xs sm:text-sm font-bold bg-black text-white dark:bg-white dark:text-black hover:scale-[1.02] transition-transform"
          >
            <span>{track.ctaLabel}</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </div>

      {singleDetail && singleDetail.collection ? (
        <PublicTopicList
          sections={singleDetail.sections}
          items={singleDetail.items}
          workspaceHref={`${track.workspacePath}/${singleDetail.collection.slug}`}
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {collections.map((col) => (
            <div
              key={col.id}
              className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50/70 dark:bg-zinc-950 p-6 flex flex-col justify-between gap-4"
            >
              <div>
                <div className="text-xs font-mono text-zinc-500">
                  {col.badge_text || track.shortTitle} · {col.item_count} Problems
                </div>
                <h2 className="font-lexend font-bold text-xl mt-1.5">
                  {col.title}
                </h2>
                {col.description && (
                  <p className="text-xs sm:text-sm text-zinc-600 dark:text-zinc-400 mt-2 leading-relaxed">
                    {col.description}
                  </p>
                )}
              </div>
              <div className="flex flex-wrap items-center gap-3 pt-2">
                <Link
                  href={`/courses/sheet/${col.slug}`}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-bold border border-zinc-300 dark:border-zinc-700 hover:border-[#6C47FF] transition-colors"
                >
                  <span>View Syllabus ({col.item_count})</span>
                </Link>
                <Link
                  href={`${track.workspacePath}/${col.slug}`}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-bold bg-[#FF6000] text-white hover:opacity-90 transition-opacity"
                >
                  <span>Open Tracker</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </div>
          ))}
        </div>
      )}
    </PublicPageShell>
  );
}
