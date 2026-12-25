import React from "react";
import { KindDirectoryView } from "@/components/workspace/kind-page-views";

export const dynamic = "force-dynamic";

export default async function RoleWisePage() {
  return (
    <KindDirectoryView
      kind="role_wise"
      title="Role Wise Preparation"
      subtitle="Targeted Q&A guides by engineering role (Java Backend, Full-Stack, Frontend, SDE)."
      basePath="/preparation/role-wise"
      searchPlaceholder="Search roles (e.g., Java Backend Developer, SDE)..."
      itemLabel="Q&As"
    />
  );
}
