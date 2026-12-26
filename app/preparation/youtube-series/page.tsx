import React from "react";
import { KindDirectoryView } from "@/components/workspace/kind-page-views";

export const dynamic = "force-dynamic";

export default async function YoutubeSeriesDirectoryPage() {
  return (
    <KindDirectoryView
      kind="youtube_series"
      title="YouTube Series"
      subtitle="Structured Java course modules, lecture notes, and practice problems from our YouTube series."
      basePath="/preparation/youtube-series"
      searchPlaceholder="Search YouTube series..."
      itemLabel="Lessons & Problems"
    />
  );
}
