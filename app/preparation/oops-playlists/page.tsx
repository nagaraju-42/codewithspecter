import React from "react";
import { KindDirectoryView } from "@/components/workspace/kind-page-views";

export const dynamic = "force-dynamic";

export default async function OopsPlaylistsPage() {
  return (
    <KindDirectoryView
      kind="core_subject"
      subCategory="OOPs"
      title="Object-Oriented Programming (OOPs)"
      subtitle="Java classes, encapsulation, inheritance, polymorphism, abstraction, and SOLID principles."
      basePath="/preparation/core-subjects"
      itemLabel="Lessons"
      autoOpenSingle
    />
  );
}
