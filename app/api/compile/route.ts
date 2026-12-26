import { NextResponse } from "next/server";

export async function POST() {
  return NextResponse.json(
    { error: "Online compiler is currently disabled" },
    { status: 404 }
  );
}
