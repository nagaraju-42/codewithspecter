import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { getHomePageData } from "@/lib/data/queries";
import {
  buildBreadcrumbJsonLd,
  SITE_URL,
  TRACK_CONFIGS,
} from "@/lib/seo/catalog";
import {
  JsonLdScript,
  PublicPageShell,
} from "@/components/marketing/public-course-views";

export const revalidate = 300;

export const metadata: Metadata = {
  title: "About CodeWithSpecter (Code With Specter) — Nagaraju (@HeyNagaraju)",
  description:
    "CodeWithSpecter (Code With Specter / Specter Code With Nagaraju / HeyNagaraju) — official 24/7 coding hub created by Nagaraju for JAVA WITH DSA, DSA Sheets, 20 Patterns, Package Wise DSA, and SQL Sheet.",
  keywords: [
    "CodeWithSpecter",
    "Code With Specter",
    "Specter Code With Nagaraju",
    "Code With Nagaraju",
    "HeyNagaraju",
    "Nagaraju Mundrathi",
  ],
  alternates: { canonical: "/about" },
  openGraph: {
    url: `${SITE_URL}/about`,
    title: "About CodeWithSpecter & Nagaraju (@HeyNagaraju)",
    description:
      "Meet the creator behind CodeWithSpecter (Code With Specter) and HeyNagaraju on YouTube.",
  },
};

export default async function AboutPage() {
  const { settings } = await getHomePageData();
  const ytUrl = settings.youtube_url || "https://www.youtube.com/@HeyNagaraju";

  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "ProfilePage",
        "@id": `${SITE_URL}/about#profile`,
        url: `${SITE_URL}/about`,
        mainEntity: {
          "@type": "Person",
          name: "Nagaraju",
          alternateName: [
            "HeyNagaraju",
            "CodeWithSpecter",
            "Code With Specter",
            "Specter Code With Nagaraju",
            "Code With Nagaraju",
          ],
          url: SITE_URL,
          sameAs: [ytUrl, SITE_URL],
          jobTitle: "Java & DSA Course Creator",
        },
      },
      buildBreadcrumbJsonLd([
        { name: "Home", path: "/" },
        { name: "About", path: "/about" },
      ]),
    ],
  };

  return (
    <PublicPageShell
      settings={settings}
      breadcrumbs={[
        { name: "Home", href: "/" },
        { name: "About CodeWithSpecter & @HeyNagaraju", href: "/about" },
      ]}
    >
      <JsonLdScript data={jsonLd} />

      <div className="max-w-3xl space-y-6">
        <span className="inline-flex text-xs font-bold uppercase tracking-wider text-[#FF6000]">
          Official Platform · By @HeyNagaraju
        </span>
        <h1 className="font-lexend font-bold text-3xl sm:text-4xl md:text-5xl tracking-tight">
          CodeWithSpecter — Code With Specter by Nagaraju
        </h1>
        <p className="text-sm sm:text-base text-zinc-600 dark:text-zinc-400 leading-relaxed">
          <strong>CodeWithSpecter</strong> (also searched as{" "}
          <strong>Code With Specter</strong>,{" "}
          <strong>Specter Code With Nagaraju</strong>, and{" "}
          <strong>Code With Nagaraju</strong>) is the companion learning hub
          built by <strong>Nagaraju (@HeyNagaraju)</strong> so students learning{" "}
          <strong>JAVA WITH DSA</strong> on YouTube always have clean,
          structured practice tracks, Drive notes, and 24/7 progress tracking in
          one place.
        </p>

        <div className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50/70 dark:bg-zinc-950 p-6 space-y-4">
          <h2 className="font-lexend font-bold text-xl">
            What You Can Practice 24/7
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {TRACK_CONFIGS.map((track) => (
              <Link
                key={track.slug}
                href={`/courses/${track.slug}`}
                className="flex items-center justify-between px-4 py-3 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-black hover:border-[#6C47FF] transition-colors text-sm font-semibold"
              >
                <span>{track.shortTitle}</span>
                <ArrowRight className="w-4 h-4 text-[#6C47FF]" />
              </Link>
            ))}
          </div>
        </div>

        <div className="flex flex-wrap gap-3 pt-2">
          <a
            href={ytUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 rounded-full px-6 py-3 text-xs sm:text-sm font-bold bg-[#FF6000] text-white hover:opacity-90 transition-opacity"
          >
            <span>Watch @HeyNagaraju on YouTube</span>
            <ArrowRight className="w-4 h-4" />
          </a>
          <Link
            href="/courses"
            className="inline-flex items-center gap-2 rounded-full px-6 py-3 text-xs sm:text-sm font-bold border border-zinc-300 dark:border-zinc-700 hover:border-black dark:hover:border-white transition-colors"
          >
            <span>Browse All Courses</span>
          </Link>
        </div>
      </div>
    </PublicPageShell>
  );
}
