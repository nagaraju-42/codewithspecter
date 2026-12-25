import React from "react";
import { getCurrentSessionUser } from "@/lib/auth/session";
import { getHomePageData } from "@/lib/data/queries";
import { MarketingHeader } from "@/components/marketing/marketing-header";
import { HomeLanding } from "@/components/marketing/home-landing";
import { MarketingFooter } from "@/components/marketing/marketing-footer";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const [{ user }, homeData] = await Promise.all([
    getCurrentSessionUser(),
    getHomePageData(),
  ]);

  return (
    <div className="min-h-screen flex flex-col bg-white dark:bg-black">
      <MarketingHeader user={user} settings={homeData.settings} />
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
