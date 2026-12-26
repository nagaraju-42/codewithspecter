import React from "react";
import { KindDirectoryView } from "@/components/workspace/kind-page-views";

export const dynamic = "force-dynamic";

export default async function YoutubeSeriesDirectoryPage() {
  return (
    <KindDirectoryView
      kind="youtube_series"
      title="YouTube Series"
      subtitle="Full Java with DSA YouTube series featuring module problems, video links, and Google Drive notes."
      basePath="/preparation/youtube-series"
      searchPlaceholder="Search YouTube series..."
      itemLabel="Lessons & Problems"
    />
  );
}
