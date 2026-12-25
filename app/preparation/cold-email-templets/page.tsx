import React from "react";
import { KindDirectoryView } from "@/components/workspace/kind-page-views";

export const dynamic = "force-dynamic";

export default async function ColdEmailPage() {
  return (
    <KindDirectoryView
      kind="cold_email"
      title="Cold Email Templates"
      subtitle="Ready-to-copy outreach, referral, and internship templates with placeholders."
      basePath="/preparation/cold-email-templets"
      searchPlaceholder="Search email templates..."
      itemLabel="Templates"
      autoOpenSingle
    />
  );
}
