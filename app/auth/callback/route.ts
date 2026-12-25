import { NextResponse, type NextRequest } from "next/server";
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
  const next = sanitizeRedirectPath(searchParams.get("next"));

  if (!code) {
    return NextResponse.redirect(`${origin}/signin?error=missing_code`);
  }

  const supabase = await createClient();
  if (!supabase) {
    return NextResponse.redirect(`${origin}/signin?error=supabase_not_configured`);
  }

  const { data, error } = await supabase.auth.exchangeCodeForSession(code);
  if (error || !data?.user) {
    return NextResponse.redirect(`${origin}/signin?error=oauth_failed`);
  }

  if (isAllowlistedAdminEmail(data.user.email)) {
    const adminClient = createAdminClient();
    if (adminClient) {
      await adminClient.auth.admin.updateUserById(data.user.id, {
        app_metadata: { ...(data.user.app_metadata ?? {}), role: "admin" },
      });
      await supabase.auth.refreshSession();
    }
  }

  return NextResponse.redirect(`${origin}${next}`);
}
