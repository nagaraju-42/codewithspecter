import { redirect } from "next/navigation";

export const dynamic = "force-dynamic";

export default function OnlineCompilerHiddenPage() {
  redirect("/preparation/dsa-sheets");
}
