import React from "react";
import { getHomePageData } from "@/lib/data/queries";
import { MarketingHeader } from "@/components/marketing/marketing-header";
import { HomeLanding } from "@/components/marketing/home-landing";
import { MarketingFooter } from "@/components/marketing/marketing-footer";

export const revalidate = 120;

const SITE_URL =
  process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/$/, "") ||
  "https://codewithspecter.vercel.app";

export default async function HomePage() {
  const homeData = await getHomePageData();

  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebSite",
        "@id": `${SITE_URL}/#website`,
        url: SITE_URL,
        name: "CodeWithSpecter",
        alternateName: [
          "Code With Specter",
          "Specter",
          "Specter Code With Nagaraju",
          "Code With Nagaraju",
          "HeyNagaraju",
        ],
        description: homeData.settings.hero_subtitle,
      },
      {
        "@type": "EducationalOrganization",
        "@id": `${SITE_URL}/#organization`,
        name: "CodeWithSpecter",
        alternateName: ["Code With Specter", "Specter Coding"],
        url: SITE_URL,
        sameAs: [homeData.settings.youtube_url || "https://www.youtube.com/@HeyNagaraju"],
      },
      {
        "@type": "Person",
        "@id": `${SITE_URL}/#creator`,
        name: "Nagaraju",
        alternateName: [
          "HeyNagaraju",
          "Code With Nagaraju",
          "CodeWithSpecter",
          "Specter",
        ],
        url: homeData.settings.youtube_url || "https://www.youtube.com/@HeyNagaraju",
        sameAs: ["https://www.youtube.com/@HeyNagaraju", SITE_URL],
        jobTitle: "Java & DSA Educator",
      },
    ],
  };

  return (
    <div className="min-h-screen flex flex-col bg-white dark:bg-black">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <MarketingHeader user={null} settings={homeData.settings} />
      <div className="flex-1">
        <HomeLanding
          settings={homeData.settings}
          features={homeData.features}
          marquee={homeData.marquee}
          faqs={homeData.faqs}
        />
      </div>
      <MarketingFooter settings={homeData.settings} />
    </div>
  );
}
