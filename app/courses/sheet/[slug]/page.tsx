import type { Metadata } from "next";
import { notFound } from "next/navigation";
import {
  getAllCollectionsWithCounts,
  getCollectionDetail,
  getHomePageData,
} from "@/lib/data/queries";
import {
  buildBreadcrumbJsonLd,
  getTrackForCollection,
  getWorkspaceHrefForCollection,
  SITE_URL,
} from "@/lib/seo/catalog";
import {
  JsonLdScript,
  PublicPageShell,
  PublicTopicList,
} from "@/components/marketing/public-course-views";

export const revalidate = 300;

export async function generateStaticParams() {
  const cols = await getAllCollectionsWithCounts();
  return cols.map((c) => ({ slug: c.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const { collection, items } = await getCollectionDetail(slug);
  if (!collection) return { title: "Sheet Not Found" };

  const title = `${collection.title} (${items.length} Topics) | CodeWithSpecter`;
  const description = `${collection.title} on CodeWithSpecter (Code With Specter by Nagaraju @HeyNagaraju) — explore all ${items.length} structured topics, difficulty levels, and progress tracking.`;

  return {
    title,
    description,
    keywords: [
      collection.title,
      `${collection.title} CodeWithSpecter`,
      "CodeWithSpecter",
      "Code With Specter",
      "HeyNagaraju",
    ],
    alternates: { canonical: `/courses/sheet/${slug}` },
    openGraph: {
      url: `${SITE_URL}/courses/sheet/${slug}`,
      title,
      description,
    },
  };
}

export default async function PublicSheetDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const [{ settings }, detail] = await Promise.all([
    getHomePageData(),
    getCollectionDetail(slug),
  ]);

  if (!detail.collection || !detail.collection.is_published) {
    notFound();
  }

  const { collection, sections, items } = detail;
  const track = getTrackForCollection(collection);
  const workspaceHref = getWorkspaceHrefForCollection(collection);

  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Course",
        name: collection.title,
        description:
          collection.description ||
          `${collection.title} syllabus on CodeWithSpecter by Nagaraju (@HeyNagaraju).`,
        provider: {
          "@type": "Organization",
          name: "CodeWithSpecter",
          sameAs: SITE_URL,
        },
        url: `${SITE_URL}/courses/sheet/${slug}`,
      },
      buildBreadcrumbJsonLd([
        { name: "Home", path: "/" },
        { name: "Courses", path: "/courses" },
        { name: track.shortTitle, path: `/courses/${track.slug}` },
        { name: collection.title, path: `/courses/sheet/${slug}` },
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
        { name: collection.title, href: `/courses/sheet/${slug}` },
      ]}
    >
      <JsonLdScript data={jsonLd} />

      <div className="max-w-3xl space-y-3 mb-10">
        <div className="text-xs font-bold uppercase tracking-wider text-[#FF6000]">
          {track.title} · {items.length} Topics
        </div>
        <h1 className="font-lexend font-bold text-3xl sm:text-4xl tracking-tight">
          {collection.title}
        </h1>
        {collection.description && (
          <p className="text-sm sm:text-base text-zinc-600 dark:text-zinc-400 leading-relaxed">
            {collection.description}
          </p>
        )}
      </div>

      <PublicTopicList
        sections={sections}
        items={items}
        workspaceHref={workspaceHref}
      />
    </PublicPageShell>
  );
}
