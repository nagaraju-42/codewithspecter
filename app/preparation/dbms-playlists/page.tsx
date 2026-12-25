import React from "react";
import { KindDirectoryView } from "@/components/workspace/kind-page-views";

export const dynamic = "force-dynamic";

export default async function DbmsPlaylistsPage() {
  return (
    <KindDirectoryView
      kind="core_subject"
      subCategory="DBMS"
      title="DBMS Core Track"
      subtitle="Database Management Systems fundamentals, ER models, normalization, and transactions."
      basePath="/preparation/core-subjects"
      itemLabel="Lessons"
      autoOpenSingle
    />
  );
}
