import React from "react";
import { KindDirectoryView } from "@/components/workspace/kind-page-views";

export const dynamic = "force-dynamic";

export default async function SystemDesignPlaylistsPage() {
  return (
    <KindDirectoryView
      kind="sd_playlist"
      title="System Design Playlists"
      subtitle="Scalable system architecture walkthroughs and practical design patterns."
      basePath="/preparation/system-design-playlists"
      itemLabel="Lessons"
    />
  );
}
