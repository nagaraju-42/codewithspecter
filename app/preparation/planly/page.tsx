import React from "react";
import { redirect } from "next/navigation";
import { getCurrentSessionUser } from "@/lib/auth/session";
import { getDashboardAnalytics } from "@/lib/data/queries";
import { PlanlyClient } from "@/components/workspace/planly-client";

export const dynamic = "force-dynamic";

export default async function PlanlyPage() {
  const { user } = await getCurrentSessionUser();
  if (!user) redirect("/signin?callbackUrl=/preparation/planly");

  const analytics = await getDashboardAnalytics(user.id);

  return (
    <PlanlyClient
      collections={analytics.collections}
      initialPlans={analytics.plans}
    />
  );
}
