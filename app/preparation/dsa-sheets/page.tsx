import React from "react";
import { KindDirectoryView } from "@/components/workspace/kind-page-views";

export const dynamic = "force-dynamic";

export default async function DsaSheetsPage() {
  return (
    <KindDirectoryView
      kind="dsa_sheet"
      title="DSA & Java Sheets"
      subtitle="Curated problem sheets from the Java series and structured DSA roadmaps."
      basePath="/preparation/dsa-sheets"
      searchPlaceholder="Search sheets..."
      itemLabel="Problems"
    />
  );
}
