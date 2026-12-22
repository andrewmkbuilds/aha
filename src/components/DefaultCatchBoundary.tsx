import { Link, rootRouteId, useMatch, useRouter, type ErrorComponentProps } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import BrandMark from "@/components/app/BrandMark";
import { isStaleBundleError, recoverStaleBundle } from "@/lib/bundleRecovery";
import { typePageTitle } from "@/lib/ui";

function messageOf(error: unknown): string {
  const raw = typeof error === "string" ? error : error instanceof Error ? error.message : "";
  if (!raw) return "An unexpected error stopped this page from loading.";
  return raw.length > 240 ? `${raw.slice(0, 240)}…` : raw;
}

export function DefaultCatchBoundary({ error }: Partial<ErrorComponentProps>) {
  const router = useRouter();
  const isRoot = useMatch({ strict: false, select: (state) => state.id === rootRouteId });
  const stale = isStaleBundleError(error);
  const [reloading, setReloading] = useState(false);

  useEffect(() => {
    if (stale) setReloading(recoverStaleBundle());
  }, [stale]);

  return (
    <div className="flex min-h-[70svh] items-center justify-center px-6 py-20">
      <div className="w-full max-w-md">
        <div className="flex items-center gap-2.5">
          <BrandMark size="md" />
          <span className="font-mono text-[10px] uppercase tracking-[0.22em] text-muted-foreground">
            AHA · Interrupted
          </span>
        </div>

        <h1 className={`mt-6 ${typePageTitle}`}>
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
            onClick={() => void router.invalidate()}
            className="inline-flex h-9 items-center rounded-lg bg-primary px-3.5 text-[13px] font-medium text-white transition-colors hover:bg-[#9F75FF]"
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
