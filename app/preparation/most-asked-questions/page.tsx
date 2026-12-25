import React from "react";
import { KindDirectoryView } from "@/components/workspace/kind-page-views";

export const dynamic = "force-dynamic";

export default async function MostAskedQuestionsPage() {
  return (
    <KindDirectoryView
      kind="interview_qa"
      title="Interview Questions"
      subtitle="Most-asked technical interview questions by technology and topic with concise answers."
      basePath="/preparation/most-asked-questions"
      searchPlaceholder="Search technologies (e.g., Java, Spring Boot, SQL)..."
      itemLabel="Q&As"
    />
  );
}
