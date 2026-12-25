import React from "react";
import { KindDirectoryView } from "@/components/workspace/kind-page-views";

export const dynamic = "force-dynamic";

export default async function PackageWisePage() {
  return (
    <KindDirectoryView
      kind="package_dsa"
      title="Package Wise DSA Sheet"
      subtitle="Structured problem sets organized by target compensation tiers and readiness."
      basePath="/preparation/package-wise-dsa-sheet"
      searchPlaceholder="Search package tracks..."
      itemLabel="Problems"
      autoOpenSingle
    />
  );
}
