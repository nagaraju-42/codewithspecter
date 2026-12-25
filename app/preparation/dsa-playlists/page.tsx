import React from "react";
import { KindDirectoryView } from "@/components/workspace/kind-page-views";

export const dynamic = "force-dynamic";

export default async function DsaPlaylistsPage() {
  return (
    <KindDirectoryView
      kind="dsa_playlist"
      title="DSA Playlists"
      subtitle="Structured Java & DSA video playlists synced with practice problems."
      basePath="/preparation/dsa-playlists"
      searchPlaceholder="Search playlists..."
      itemLabel="Lessons"
    />
  );
}
