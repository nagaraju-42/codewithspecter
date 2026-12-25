export function getSupabaseEnv() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
  const key =
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ??
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ??
    "";

  const isConfigured =
    Boolean(url) &&
    Boolean(key) &&
    !url.includes("YOUR_PROJECT_REF") &&
    !key.includes("YOUR_KEY");

  return { url, key, isConfigured };
}
