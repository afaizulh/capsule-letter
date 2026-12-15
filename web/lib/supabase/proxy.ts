import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { requireSupabaseEnv } from "@/lib/supabase/env";
import {
  REMEMBER_COOKIE,
  remembersSession,
  withSessionLifetime,
} from "@/lib/supabase/session";

export async function updateSession(request: NextRequest) {
  const { url, key } = requireSupabaseEnv();
  const rememberMe = remembersSession(
    request.cookies.get(REMEMBER_COOKIE)?.value,
  );
  let response = NextResponse.next({ request });

  const supabase = createServerClient(url, key, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value }) =>
          request.cookies.set(name, value),
        );
        response = NextResponse.next({ request });
        cookiesToSet.forEach(({ name, value, options }) =>
          response.cookies.set(
            name,
            value,
            withSessionLifetime(options, rememberMe),
          ),
        );
      },
    },
  });

  // Refresh the session so Server Components always see a valid user.
  await supabase.auth.getUser();

  return response;
}
