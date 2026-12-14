export function requireSupabaseEnv() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key =
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!url || !key) {
    throw new Error(
      "Missing Supabase environment variables. Copy .env.example to .env.local and set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY (the publishable/anon key).",
    );
  }

  if (key.startsWith("sb_secret_")) {
    throw new Error(
      "A Supabase secret key is being used as a public key. Use the publishable (sb_publishable_...) or anon key instead, and revoke the exposed secret key.",
    );
  }

  return { url, key };
}
