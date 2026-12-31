import React from "react";
import { getHomePageData } from "@/lib/data/queries";
import { SITE_URL } from "@/lib/seo/catalog";
import { MarketingHeader } from "@/components/marketing/marketing-header";
import { HomeLanding } from "@/components/marketing/home-landing";
import { MarketingFooter } from "@/components/marketing/marketing-footer";

export const revalidate = 120;

export default async function HomePage() {
  const homeData = await getHomePageData();
  const ytUrl = homeData.settings.youtube_url || "https://www.youtube.com/@HeyNagaraju";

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
        alternateName: ["Code With Specter", "Specter Coding", "Code With Nagaraju"],
        url: SITE_URL,
        sameAs: [ytUrl],
      },
      {
        "@type": "Person",
        "@id": `${SITE_URL}/#creator`,
        name: "Nagaraju",
        alternateName: [
          "HeyNagaraju",
          "Code With Nagaraju",
          "CodeWithSpecter",
          "Code With Specter",
          "Specter",
        ],
        url: ytUrl,
        sameAs: [ytUrl, SITE_URL],
        jobTitle: "Java & DSA Course Creator",
      },
      {
        "@type": "Course",
        name: "JAVA WITH DSA",
        description:
          "Structured Java and Data Structures course by Nagaraju (@HeyNagaraju) with module notes and 24/7 coding sheets.",
        url: `${SITE_URL}/courses/java-with-dsa`,
        provider: {
          "@id": `${SITE_URL}/#organization`,
        },
      },
      ...(homeData.faqs.length > 0
        ? [
            {
              "@type": "FAQPage",
              mainEntity: homeData.faqs.map((faq) => ({
                "@type": "Question",
                name: faq.title,
                acceptedAnswer: {
                  "@type": "Answer",
                  text: faq.body,
                },
              })),
            },
          ]
        : []),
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
