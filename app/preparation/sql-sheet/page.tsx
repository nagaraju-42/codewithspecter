import React from "react";
import { KindDirectoryView } from "@/components/workspace/kind-page-views";

export const dynamic = "force-dynamic";

export default async function SqlSheetPage() {
  return (
    <KindDirectoryView
      kind="sql_sheet"
      title="SQL Sheet"
      subtitle="Hands-on SQL query questions, joins, window functions, and schema drills."
      basePath="/preparation/sql-sheet"
      searchPlaceholder="Search SQL tracks..."
      itemLabel="Queries"
      autoOpenSingle
    />
  );
}
