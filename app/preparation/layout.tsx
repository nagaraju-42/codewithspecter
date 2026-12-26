import React from "react";
import { redirect } from "next/navigation";
import { getCurrentSessionUser } from "@/lib/auth/session";
import { getSidebarNavData } from "@/lib/data/queries";
import { WorkspaceShell } from "@/components/workspace/workspace-shell";

export const dynamic = "force-dynamic";

export default async function PreparationLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const [{ user }, { dsaSheetsNav, youtubeSeriesNav }] = await Promise.all([
    getCurrentSessionUser(),
    getSidebarNavData(),
  ]);

  if (!user) {
    redirect("/signin?callbackUrl=/preparation");
  }

  return (
    <WorkspaceShell
      user={user}
      dsaSheetsNav={dsaSheetsNav}
      youtubeSeriesNav={youtubeSeriesNav}
    >
      {children}
    </WorkspaceShell>
  );
}
