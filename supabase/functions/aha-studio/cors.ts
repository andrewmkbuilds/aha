const DEFAULT_HEADERS: Record<string, string> = {
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  Vary: "Origin",
};

export function corsHeaders(req: Request): Record<string, string> {
  const origin = req.headers.get("origin") ?? "";
  const allowedRaw = Deno.env.get("ALLOWED_ORIGINS") ?? "";

  if (!allowedRaw.trim()) {
    return {
      ...DEFAULT_HEADERS,
      "Access-Control-Allow-Origin": origin || "*",
    };
  }

  const allowed = allowedRaw
    .split(/[\s,;]+/)
    .map((s) => s.trim().replace(/\/+$/, ""))
    .filter(Boolean);

  const matched = allowed.some((rule) => {
    if (rule === "*") return true;
    if (rule.startsWith("*.")) {
      try {
        const host = new URL(origin).hostname;
        return host === rule.slice(2) || host.endsWith(rule.slice(1));
      } catch {
        return false;
      }
    }
    return rule === origin;
  });

  return {
    ...DEFAULT_HEADERS,
    "Access-Control-Allow-Origin": matched && origin ? origin : (allowed[0] ?? "*"),
  };
}

export function jsonResponse(req: Request, body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      ...corsHeaders(req),
      "Content-Type": "application/json; charset=utf-8",
    },
  });
}
