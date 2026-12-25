import React from "react";
import { KindDirectoryView } from "@/components/workspace/kind-page-views";

export const dynamic = "force-dynamic";

export default async function YoutubeSeriesDirectoryPage() {
  return (
    <KindDirectoryView
      kind="youtube_series"
      title="YouTube Series"
      subtitle="Structured Java course modules, lecture notes, runnable examples, and practice problems linked directly to our Online Compiler."
      basePath="/preparation/youtube-series"
      searchPlaceholder="Search YouTube series..."
      itemLabel="Lessons & Problems"
    />
  );
}
