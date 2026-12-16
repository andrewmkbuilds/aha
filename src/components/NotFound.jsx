import { Link } from "@tanstack/react-router";

export function NotFound({ children }) {
  return (
    <div className="flex min-h-[70svh] items-center justify-center px-6 py-20">
      <div className="w-full max-w-md">
        <div className="flex items-center gap-2.5">
          <span className="grid h-8 w-8 place-items-center rounded-[10px] bg-gradient-to-br from-[#8B5CF6] to-[#6366F1]">
            <span className="h-2 w-2 rounded-full bg-white" />
          </span>
          <span className="font-mono text-[10px] uppercase tracking-[0.22em] text-muted-foreground">
            404 · Not found
          </span>
        </div>

        <h1 className="mt-7 text-[26px] font-medium leading-[1.15] tracking-[-0.03em]">
          This page isn&rsquo;t on the map.
        </h1>
        <p className="mt-2.5 text-[13.5px] leading-relaxed text-muted-foreground">
          {children ?? "The link may be out of date, or the page may have moved. Your progress is untouched."}
        </p>

        <div className="mt-7 flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => window.history.back()}
            className="inline-flex h-9 items-center rounded-lg border border-border px-3.5 text-[13px] text-foreground transition-colors hover:bg-secondary"
          >
            Go back
          </button>
          <Link
            to="/"
            className="inline-flex h-9 items-center rounded-lg bg-[#8B5CF6] px-3.5 text-[13px] font-medium text-white transition-colors hover:bg-[#9F75FF]"
          >
            Return to AHA
          </Link>
        </div>
      </div>
    </div>
  );
}