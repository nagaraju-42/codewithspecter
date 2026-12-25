import React from "react";
import { KindDirectoryView } from "@/components/workspace/kind-page-views";

export const dynamic = "force-dynamic";

export default async function PatternsPage() {
  return (
    <KindDirectoryView
      kind="dsa_pattern"
      title="20 Essential DSA Patterns"
      subtitle="Master repeatable coding patterns — sliding window, two pointers, trees, graphs, and DP."
      basePath="/preparation/20-essential-dsa-patterns"
      searchPlaceholder="Search coding patterns..."
      itemLabel="Problems"
      autoOpenSingle
    />
  );
}
