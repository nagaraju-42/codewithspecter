import React from "react";
import { getCoolNotes } from "@/lib/data/queries";
import { NotesClient } from "@/components/workspace/notes-client";

export const dynamic = "force-dynamic";

export default async function CoolNotesPage() {
  const notes = await getCoolNotes();
  return <NotesClient notes={notes} />;
}
