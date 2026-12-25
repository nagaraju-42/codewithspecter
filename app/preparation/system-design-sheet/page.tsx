import React from "react";
import { KindDirectoryView } from "@/components/workspace/kind-page-views";

export const dynamic = "force-dynamic";

export default async function SystemDesignSheetPage() {
  return (
    <KindDirectoryView
      kind="system_design_sheet"
      title="System Design Sheet"
      subtitle="HLD & LLD architecture scenarios with diagrams, trade-offs, and video walkthroughs."
      basePath="/preparation/system-design-sheet"
      searchPlaceholder="Search system design topics..."
      itemLabel="Topics"
      autoOpenSingle
    />
  );
}
