import React from "react";
import { getResumeTemplates } from "@/lib/data/queries";
import { ResumesClient } from "@/components/workspace/resumes-client";

export const dynamic = "force-dynamic";

export default async function ResumeTemplatesPage() {
  const templates = await getResumeTemplates();
  return <ResumesClient templates={templates} />;
}
