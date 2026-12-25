import React from "react";
import { KindDirectoryView } from "@/components/workspace/kind-page-views";

export const dynamic = "force-dynamic";

export default async function CompanyWiseDsaPage() {
  return (
    <KindDirectoryView
      kind="company_dsa"
      title="Company Wise DSA Sheet"
      subtitle="Practice interview problems organized by target engineering companies."
      basePath="/preparation/company-wise-dsa-sheet"
      searchPlaceholder="Search companies (e.g., Google, Amazon, Microsoft)..."
      itemLabel="Questions"
    />
  );
}
