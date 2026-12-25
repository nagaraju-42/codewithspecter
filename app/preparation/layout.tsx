import React from "react";
import { redirect } from "next/navigation";
import { getCurrentSessionUser } from "@/lib/auth/session";
import { getCollectionsByKind, getYoutubeSeriesCollections } from "@/lib/data/queries";
import { WorkspaceShell } from "@/components/workspace/workspace-shell";

export const dynamic = "force-dynamic";

export default async function PreparationLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { user } = await getCurrentSessionUser();
  if (!user) {
    redirect("/signin?callbackUrl=/preparation");
  }

  const [dsaSheets, youtubeSeries] = await Promise.all([
    getCollectionsByKind("dsa_sheet"),
    getYoutubeSeriesCollections(),
  ]);

  return (
    <WorkspaceShell
      user={user}
      dsaSheetsNav={dsaSheets.map((s) => ({ slug: s.slug, title: s.title }))}
      youtubeSeriesNav={youtubeSeries.map((s) => ({ slug: s.slug, title: s.title }))}
    >
      {children}
    </WorkspaceShell>
  );
}
