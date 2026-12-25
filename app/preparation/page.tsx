import React from "react";
import { redirect } from "next/navigation";
import { getCurrentSessionUser } from "@/lib/auth/session";
import { getDashboardAnalytics } from "@/lib/data/queries";
import { DashboardClient } from "@/components/workspace/dashboard-client";

export const dynamic = "force-dynamic";

export default async function PreparationDashboardPage() {
  const { user } = await getCurrentSessionUser();
  if (!user) redirect("/signin?callbackUrl=/preparation");

  const analytics = await getDashboardAnalytics(user.id);

  return (
    <DashboardClient
      progressRows={analytics.progressRows}
      collections={analytics.collections}
      items={analytics.items}
      plans={analytics.plans}
    />
  );
}
