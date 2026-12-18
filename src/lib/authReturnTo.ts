const AUTH_PAGES = new Set(["/login", "/register", "/forgot-password", "/reset-password", "/auth/callback"]);

const STRIP_PARAMS = [
  "returnTo",
  "from_url",
  "code",
  "token_hash",
  "type",
  "error",
  "error_code",
  "error_description",
];

export function sanitizeReturnTo(raw?: string | null, fallback = "/dashboard"): string {
  if (!raw || typeof window === "undefined") return fallback;
  try {
    const url = new URL(raw, window.location.origin);
    if (url.origin !== window.location.origin) return fallback;
    for (const param of STRIP_PARAMS) {
      url.searchParams.delete(param);
    }
    const normalized = url.pathname.replace(/\/+$/, "") || "/";
    if (AUTH_PAGES.has(normalized)) return fallback;
    const path = url.pathname + url.search;
    if (!path.startsWith("/") || path.startsWith("//") || path.includes("\\")) return fallback;
    return path;
  } catch {
    return fallback;
  }
}

export function safeReturnTo(search?: string): string {
  if (typeof window === "undefined") return "/dashboard";
  const params = new URLSearchParams(search ?? window.location.search);
  return sanitizeReturnTo(params.get("returnTo") || params.get("from_url") || params.get("next"));
}

export function returnToSearch(returnTo?: string): { returnTo?: string } {
  return returnTo && returnTo !== "/dashboard" && returnTo !== "/" ? { returnTo } : {};
}
