import { useEffect, useState } from "react";
import { Link, rootRouteId, useMatch, useRouter } from "@tanstack/react-router";
import { isStaleBundleError, recoverStaleBundle } from "@/lib/bundleRecovery";

function messageOf(error) {
  const raw = typeof error === "string" ? error : error?.message;
  if (!raw) return "An unexpected error stopped this page from loading.";
  return raw.length > 240 ? `${raw.slice(0, 240)}…` : raw;
}

export function DefaultCatchBoundary({ error }) {
  const router = useRouter();
  const isRoot = useMatch({ strict: false, select: (state) => state.id === rootRouteId });
  // A route chunk from a previous build cannot render inside the app around it. That
  // is not something "Try again" can fix, so the page reloads itself onto the current
  // build instead of leaving the learner on a dead screen.
  const stale = isStaleBundleError(error);
  const [reloading, setReloading] = useState(false);

  useEffect(() => {
    if (stale) setReloading(recoverStaleBundle());
  }, [stale]);

  return (
    <div className="flex min-h-[70svh] items-center justify-center px-6 py-20">
      <div className="w-full max-w-md">
        <div className="flex items-center gap-2.5">
          <span className="grid h-8 w-8 place-items-center rounded-[10px] bg-gradient-to-br from-[#8B5CF6] to-[#6366F1]">
            <span className="h-2 w-2 rounded-full bg-white" />
          </span>
          <span className="font-mono text-[10px] uppercase tracking-[0.22em] text-muted-foreground">
            AHA · Interrupted
          </span>
        </div>

        <h1 className="mt-7 text-[26px] font-medium leading-[1.15] tracking-[-0.03em]">
          {reloading ? "Loading the current version." : "That didn’t load."}
        </h1>
        <p className="mt-2.5 text-[13.5px] leading-relaxed text-muted-foreground">
          {reloading
            ? "This page was opened from an older build of AHA. It is reloading itself now."
            : "Nothing you have saved was lost. Retrying usually clears it."}
        </p>

        <p className="mt-5 rounded-xl border border-border bg-card px-3.5 py-3 font-mono text-[11.5px] leading-relaxed text-muted-foreground">
          {messageOf(error)}
        </p>

        <div className="mt-6 flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => router.invalidate()}
            className="inline-flex h-9 items-center rounded-lg bg-[#8B5CF6] px-3.5 text-[13px] font-medium text-white transition-colors hover:bg-[#9F75FF]"
          >
            Try again
          </button>
          {isRoot ? (
            <Link
              to="/"
              className="inline-flex h-9 items-center rounded-lg border border-border px-3.5 text-[13px] text-foreground transition-colors hover:bg-secondary"
            >
              Back to AHA
            </Link>
          ) : (
            <button
              type="button"
              onClick={() => window.history.back()}
              className="inline-flex h-9 items-center rounded-lg border border-border px-3.5 text-[13px] text-foreground transition-colors hover:bg-secondary"
            >
              Go back
            </button>
          )}
        </div>
      </div>
    </div>
  );
}