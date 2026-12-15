import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { requireSupabaseEnv } from "@/lib/supabase/env";
import {
  REMEMBER_COOKIE,
  remembersSession,
  withSessionLifetime,
} from "@/lib/supabase/session";

export async function createClient(options?: { rememberMe?: boolean }) {
  // Touch cookies() first so the route is treated as dynamic during builds.
  const cookieStore = await cookies();
  const { url, key } = requireSupabaseEnv();
  const rememberMe =
    options?.rememberMe ??
    remembersSession(cookieStore.get(REMEMBER_COOKIE)?.value);

  return createServerClient(url, key, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          cookiesToSet.forEach(({ name, value, options: cookieOptions }) =>
            cookieStore.set(
              name,
              value,
              withSessionLifetime(cookieOptions, rememberMe),
            ),
          );
        } catch {
          // Called from a Server Component. The proxy refreshes sessions,
          // so it is safe to ignore when cookies cannot be written here.
        }
      },
    },
  });
}
