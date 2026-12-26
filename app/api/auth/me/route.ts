import { NextResponse } from "next/server";
import { getCurrentSessionUser } from "@/lib/auth/session";

export const dynamic = "force-dynamic";

export async function GET() {
  const { user } = await getCurrentSessionUser();
  return NextResponse.json({ user });
}
