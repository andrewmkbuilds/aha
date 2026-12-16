const AUTH_PAGES = new Set(["/login", "/register", "/forgot-password", "/reset-password"]);

export function sanitizeReturnTo(raw?: string | null): string {
  if (!raw || typeof window === "undefined") return "/dashboard";
  try {
    const url = new URL(raw, window.location.origin);
    if (url.origin !== window.location.origin) return "/dashboard";
    for (const param of ["returnTo", "from_url", "code", "error", "error_description"]) {
      url.searchParams.delete(param);
    }
    const normalized = url.pathname.replace(/\/+$/, "") || "/";
    if (AUTH_PAGES.has(normalized)) return "/dashboard";
    const path = url.pathname + url.search;
    if (!path.startsWith("/") || path.startsWith("//") || path.includes("\\")) return "/dashboard";
    return path;
  } catch {
    return "/dashboard";
  }
}

export function safeReturnTo(search?: string): string {
  if (typeof window === "undefined") return "/dashboard";
  const params = new URLSearchParams(search ?? window.location.search);
  return sanitizeReturnTo(params.get("returnTo") || params.get("from_url"));
}

export function returnToSearch(returnTo?: string): { returnTo?: string } {
  return returnTo && returnTo !== "/dashboard" && returnTo !== "/" ? { returnTo } : {};
}
