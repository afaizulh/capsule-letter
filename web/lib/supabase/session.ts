import type { CookieOptions } from "@supabase/ssr";

export const REMEMBER_COOKIE = "capsule_remember";
export const REMEMBER_MAX_AGE = 60 * 60 * 24 * 30;

/** A missing preference keeps existing sessions persistent. Only "0" opts out. */
export function remembersSession(value: string | undefined | null): boolean {
  return value !== "0";
}

/**
 * Auth cookies live for 30 days when "remember me" is on, and become session
 * cookies (gone when the browser closes) when it is off. Cookie removals use
 * maxAge 0 and must keep it.
 */
export function withSessionLifetime(
  options: CookieOptions,
  remember: boolean,
): CookieOptions {
  if (options.maxAge === 0) return options;

  if (remember) {
    return { ...options, maxAge: REMEMBER_MAX_AGE };
  }

  const next = { ...options };
  delete next.maxAge;
  delete next.expires;
  return next;
}
