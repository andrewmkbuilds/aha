const KEY = "aha:bundle-recovery";
const WINDOW_MS = 30_000;
const MAX_RELOADS = 2;

const SIGNATURE =
  /dynamically imported module|module script failed|Failed to fetch dynamically imported module/i;

export function isStaleBundleError(error: unknown): boolean {
  const message = typeof error === "string" ? error : error instanceof Error ? error.message : "";
  return SIGNATURE.test(message);
}

export function recoverStaleBundle(): boolean {
  try {
    const now = Date.now();
    const stored = JSON.parse(window.sessionStorage.getItem(KEY) || "[]") as number[];
    const recent = stored.filter((at) => now - at < WINDOW_MS);
    if (recent.length >= MAX_RELOADS) return false;
    window.sessionStorage.setItem(KEY, JSON.stringify([...recent, now]));
  } catch {
    return false;
  }
  window.location.reload();
  return true;
}
