import React from "react";
import { getAptitudeTopics } from "@/lib/data/queries";
import { AptitudeHubClient } from "@/components/workspace/aptitude-hub-client";

export const dynamic = "force-dynamic";

export default async function AptitudePage() {
  const topics = await getAptitudeTopics();
  return <AptitudeHubClient topics={topics} />;
}
