import { NextResponse, type NextRequest } from "next/server";
import type { EmailOtpType } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { isAllowlistedAdminEmail } from "@/lib/auth/session";

function sanitizeRedirectPath(nextPath: string | null): string {
  if (!nextPath || !nextPath.startsWith("/") || nextPath.startsWith("//")) {
    return "/preparation";
  }
  return nextPath;
}

export async function GET(request: NextRequest) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");
  const tokenHash = searchParams.get("token_hash");
  const otpType = searchParams.get("type") as EmailOtpType | null;
  const next = sanitizeRedirectPath(searchParams.get("next"));

  const supabase = await createClient();
  if (!supabase) {
    return NextResponse.redirect(`${origin}/signin?error=supabase_not_configured`);
  }

  let verifiedUser: { id: string; email?: string; app_metadata?: Record<string, unknown> } | null =
    null;

  if (code) {
    const { data, error } = await supabase.auth.exchangeCodeForSession(code);
    if (error || !data?.user) {
      return NextResponse.redirect(`${origin}/signin?error=oauth_failed`);
    }
    verifiedUser = data.user;
  } else if (tokenHash && otpType) {
    const { data, error } = await supabase.auth.verifyOtp({
      token_hash: tokenHash,
      type: otpType,
    });
    if (error || !data?.user) {
      return NextResponse.redirect(`${origin}/signin?error=otp_failed`);
    }
    verifiedUser = data.user;
  } else {
    return NextResponse.redirect(`${origin}/signin?error=missing_code`);
  }

  if (verifiedUser && isAllowlistedAdminEmail(verifiedUser.email)) {
    const adminClient = createAdminClient();
    if (adminClient) {
      await adminClient.auth.admin.updateUserById(verifiedUser.id, {
        app_metadata: { ...(verifiedUser.app_metadata ?? {}), role: "admin" },
      });
      await supabase.auth.refreshSession();
    }
  }

  return NextResponse.redirect(`${origin}${next}`);
}
