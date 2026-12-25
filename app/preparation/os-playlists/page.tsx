import React from "react";
import { KindDirectoryView } from "@/components/workspace/kind-page-views";

export const dynamic = "force-dynamic";

export default async function OsPlaylistsPage() {
  return (
    <KindDirectoryView
      kind="core_subject"
      subCategory="OS"
      title="Operating Systems Core Track"
      subtitle="Processes, threads, scheduling, deadlocks, virtual memory, and concurrency."
      basePath="/preparation/core-subjects"
      itemLabel="Lessons"
      autoOpenSingle
    />
  );
}
