import React from "react";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getCurrentSessionUser } from "@/lib/auth/session";
import { SignInCard } from "@/components/auth/signin-card";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Sign In",
  description:
    "Sign in to CodeWithSpecter by Nagaraju (@HeyNagaraju) to access Java YouTube Series notes, DSA Sheets, 20 DSA Patterns, Package Wise DSA, and SQL Sheet.",
  alternates: { canonical: "/signin" },
};

export default async function SignInPage({
  searchParams,
}: {
  searchParams: Promise<{ callbackUrl?: string; error?: string }>;
}) {
  const params = await searchParams;
  const { user, supabaseConfigured } = await getCurrentSessionUser();
  const callbackUrl = params.callbackUrl || "/preparation";

  if (user) {
    const safeTarget =
      callbackUrl.startsWith("/") && !callbackUrl.startsWith("//")
        ? callbackUrl
        : "/preparation";
    redirect(safeTarget);
  }

  return (
    <SignInCard
      callbackUrl={callbackUrl}
      supabaseConfigured={supabaseConfigured}
      errorCode={params.error}
    />
  );
}
