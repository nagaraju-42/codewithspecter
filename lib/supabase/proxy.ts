import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { getSupabaseEnv } from "./env";

export async function updateSession(request: NextRequest) {
  const supabaseResponse = NextResponse.next({ request });

  const { url, key, isConfigured } = getSupabaseEnv();
  if (!isConfigured) {
    return supabaseResponse;
  }

  const pathname = request.nextUrl.pathname;
  const isProtectedWorkspace =
    pathname.startsWith("/preparation") || pathname.startsWith("/admin");
  const isAuthFlow = pathname.startsWith("/auth") || pathname === "/signin";
  const hasAuthCookie = request.cookies
    .getAll()
    .some((c) => c.name.startsWith("sb-"));

  // Skip Supabase session verification on anonymous public/SEO routes
  if (!hasAuthCookie) {
    if (isProtectedWorkspace) {
      const signInUrl = request.nextUrl.clone();
      signInUrl.pathname = "/signin";
      signInUrl.searchParams.set("callbackUrl", `${pathname}${request.nextUrl.search}`);
      return NextResponse.redirect(signInUrl);
    }
    return supabaseResponse;
  }

  // Only refresh/validate tokens on workspace, admin, auth, or API traffic
  if (!isProtectedWorkspace && !isAuthFlow && !pathname.startsWith("/api")) {
    return supabaseResponse;
  }

  let response = supabaseResponse;

  const supabase = createServerClient(url, key, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet, headers) {
        cookiesToSet.forEach(({ name, value }) =>
          request.cookies.set(name, value)
        );
        response = NextResponse.next({ request });
        cookiesToSet.forEach(({ name, value, options }) =>
          response.cookies.set(name, value, options)
        );
        Object.entries(headers).forEach(([headerKey, headerValue]) =>
          response.headers.set(headerKey, headerValue)
        );
      },
    },
  });

  const { data } = await supabase.auth.getClaims();
  const claims = data?.claims;

  if (isProtectedWorkspace && !claims?.sub) {
    const signInUrl = request.nextUrl.clone();
    signInUrl.pathname = "/signin";
    signInUrl.searchParams.set("callbackUrl", `${pathname}${request.nextUrl.search}`);
    return NextResponse.redirect(signInUrl);
  }

  return response;
}
