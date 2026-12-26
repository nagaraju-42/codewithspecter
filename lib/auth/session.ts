import { cache } from "react";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { getSupabaseEnv } from "@/lib/supabase/env";

export interface SessionUser {
  id: string;
  email: string;
  fullName: string;
  avatarUrl: string | null;
  isAdmin: boolean;
}

export function getAllowedAdminEmails(): string[] {
  return (process.env.ADMIN_EMAILS ?? "")
    .split(",")
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);
}

export function isAllowlistedAdminEmail(email?: string | null): boolean {
  if (!email) return false;
  const list = getAllowedAdminEmails();
  return list.includes(email.trim().toLowerCase());
}

// Per-request React cache + JWT claims check avoids extra network round-trips to Supabase Auth.
export const getCurrentSessionUser = cache(async (): Promise<{
  user: SessionUser | null;
  supabaseConfigured: boolean;
}> => {
  const { isConfigured } = getSupabaseEnv();
  if (!isConfigured) {
    return { user: null, supabaseConfigured: false };
  }

  const supabase = await createClient();
  if (!supabase) {
    return { user: null, supabaseConfigured: false };
  }

  const { data: claimsData } = await supabase.auth.getClaims();
  const claims = claimsData?.claims as Record<string, unknown> | undefined;
  if (!claims?.sub) {
    return { user: null, supabaseConfigured: true };
  }

  let email = String(claims.email ?? "").trim();
  let appMeta = (claims.app_metadata ?? {}) as Record<string, unknown>;
  let userMeta = (claims.user_metadata ?? {}) as Record<string, unknown>;

  if (!email) {
    const { data: userData } = await supabase.auth.getUser();
    const authUser = userData?.user;
    email = (authUser?.email ?? "").trim();
    appMeta = (authUser?.app_metadata ?? appMeta) as Record<string, unknown>;
    userMeta = (authUser?.user_metadata ?? userMeta) as Record<string, unknown>;
  }

  const hasAdminClaim = appMeta?.role === "admin";
  const allowlisted = isAllowlistedAdminEmail(email);

  // Sync allowlisted admin email into app_metadata.role on first login so Postgres RLS allows admin writes.
  if (allowlisted && !hasAdminClaim) {
    const adminClient = createAdminClient();
    if (adminClient) {
      await adminClient.auth.admin.updateUserById(String(claims.sub), {
        app_metadata: { ...appMeta, role: "admin" },
      });
    }
  }

  const fullName =
    (userMeta?.full_name as string | undefined) ||
    (userMeta?.name as string | undefined) ||
    email.split("@")[0] ||
    "Learner";

  return {
    supabaseConfigured: true,
    user: {
      id: String(claims.sub),
      email,
      fullName,
      avatarUrl: (userMeta?.avatar_url as string | undefined) ?? null,
      isAdmin: hasAdminClaim || allowlisted,
    },
  };
});
