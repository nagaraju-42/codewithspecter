import React from "react";
import { redirect } from "next/navigation";
import { getCurrentSessionUser } from "@/lib/auth/session";
import { getCollectionsByKind } from "@/lib/data/queries";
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

  const [dsaSheets, dsaPlaylists] = await Promise.all([
    getCollectionsByKind("dsa_sheet"),
    getCollectionsByKind("dsa_playlist"),
  ]);

  return (
    <WorkspaceShell
      user={user}
      dsaSheetsNav={dsaSheets.map((s) => ({ slug: s.slug, title: s.title }))}
      dsaPlaylistsNav={dsaPlaylists.map((p) => ({ slug: p.slug, title: p.title }))}
    >
      {children}
    </WorkspaceShell>
  );
}
