import type { UseQueryResult } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { AlertCircle, ArrowRight, RefreshCw, Sparkles } from "lucide-react";
import type { RecommendationItem } from "@/types/database";

const FOCUS_LABEL: Record<RecommendationItem["focus"], string> = {
  weak: "Weak spot",
  review: "Review",
  extend: "Next up",
};

interface RecommendationResponse {
  recommendations: RecommendationItem[];
  empty: boolean;
}

export default function Recommendations({ query }: { query: UseQueryResult<RecommendationResponse, Error> }) {
  const { data, isLoading, isError, isFetching, refetch, error } = query;
  const items = data?.recommendations || [];

  return (
    <section className="rounded-2xl border border-border bg-card p-5">
      <div className="flex items-center justify-between">
        <h2 className="flex items-center gap-2 text-[15px] font-medium tracking-[-0.01em]">
          <Sparkles className="h-3.5 w-3.5 text-primary" /> Recommended for you
        </h2>
        {isFetching && (
          <span className="font-mono text-[9.5px] uppercase tracking-[0.14em] text-muted-foreground">
            thinking
          </span>
        )}
      </div>

      {isLoading ? (
        <div className="mt-4 space-y-2">
          {[0, 1, 2].map((i) => (
            <div key={i} className="h-[66px] skeleton rounded-xl bg-secondary" />
          ))}
        </div>
      ) : isError ? (
        <div className="mt-4 rounded-xl border border-destructive/30 bg-destructive/5 p-3.5">
          <p className="flex items-center gap-2 text-[12.5px] text-destructive">
            <AlertCircle className="h-3.5 w-3.5" /> AHA could not build recommendations just now.
          </p>
          {error?.message && (
            <p className="mt-1.5 text-[11.5px] leading-relaxed text-muted-foreground">{error.message}</p>
          )}
          <button
            type="button"
            onClick={() => void refetch()}
            className="mt-2.5 inline-flex items-center gap-1.5 text-[12px] font-medium text-foreground underline decoration-border underline-offset-4"
          >
            <RefreshCw className="h-3 w-3" /> Try again
          </button>
        </div>
      ) : items.length === 0 ? (
        <div className="mt-4 rounded-xl border border-dashed border-border p-4">
          <p className="text-[12.5px] leading-relaxed text-muted-foreground">
            {data?.empty
              ? "AHA recommends from your own answers. Study one concept and recommendations appear here."
              : "No recommendations right now."}
          </p>
          <Link
            to="/learn"
            search={{}}
            className="mt-3 inline-flex h-9 items-center gap-1.5 rounded-full bg-primary px-4 text-[12px] font-medium text-white transition-colors hover:bg-[#9F75FF]"
          >
            Start a session <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      ) : (
        <div className="mt-4 space-y-2">
          {items.map((r) => (
            <Link
              key={`${r.subject}-${r.concept}`}
              to="/learn"
              search={{ subject: r.subject, concept: r.concept }}
              className="group block rounded-xl border border-border p-3.5 transition-colors hover:border-primary/40 hover:bg-secondary/60"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="truncate text-[13.5px] font-medium">{r.concept}</p>
                  <p className="mt-0.5 text-[11px] text-muted-foreground">{r.subject}</p>
                </div>
                <span className="shrink-0 rounded-full border border-primary/25 bg-primary/8 px-2 py-0.5 font-mono text-[9px] uppercase tracking-[0.12em] text-primary">
                  {FOCUS_LABEL[r.focus] || "Review"}
                </span>
              </div>
              <p className="mt-2 text-[12px] leading-relaxed text-muted-foreground">{r.reason}</p>
              <span className="mt-2 inline-flex items-center gap-1 text-[11.5px] font-medium text-primary">
                Start <ArrowRight className="h-3 w-3 transition-transform group-hover:translate-x-0.5" />
              </span>
            </Link>
          ))}
        </div>
      )}
    </section>
  );
}
