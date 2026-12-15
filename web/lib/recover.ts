const RELOAD_KEY = "capsule:skew-reload-at";
const RELOAD_COOLDOWN_MS = 15_000;

const SKEW_PATTERN =
  /ChunkLoadError|Loading chunk|Loading CSS chunk|Failed to fetch dynamically imported module|Importing a module script failed|error loading dynamically imported module|Unable to preload CSS|Load failed/i;

/**
 * Errors thrown when a previously loaded build requests a JS/CSS chunk that no
 * longer exists after a new deployment. Reloading once picks up the new build.
 */
export function isDeploymentSkewError(error: unknown): boolean {
  const value = error as { name?: string; message?: string } | null;
  const text = `${value?.name ?? ""} ${value?.message ?? ""}`;
  return SKEW_PATTERN.test(text);
}

/**
 * Reloads the page once per cooldown so a genuine client bug cannot trap the
 * user in an infinite refresh loop.
 */
export function reloadForNewDeployment(): boolean {
  if (typeof window === "undefined") return false;

  try {
    const last = Number(window.sessionStorage.getItem(RELOAD_KEY) ?? 0);
    if (Number.isFinite(last) && Date.now() - last < RELOAD_COOLDOWN_MS) {
      return false;
    }
    window.sessionStorage.setItem(RELOAD_KEY, String(Date.now()));
  } catch {
    // Storage can be blocked (private mode, embedded webviews).
  }

  window.location.reload();
  return true;
}
