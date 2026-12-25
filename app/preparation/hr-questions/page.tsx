import React from "react";
import { KindDirectoryView } from "@/components/workspace/kind-page-views";

export const dynamic = "force-dynamic";

export default async function HrQuestionsPage() {
  return (
    <KindDirectoryView
      kind="hr_qa"
      title="HR Interview Questions"
      subtitle="Structured behavioral & HR round answers with practical framing tips."
      basePath="/preparation/hr-questions"
      searchPlaceholder="Search HR topics..."
      itemLabel="Questions"
      autoOpenSingle
    />
  );
}
