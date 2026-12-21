import { Link } from "@tanstack/react-router";
import { AlertTriangle, ArrowRight, CheckCircle2, Compass, Layers, Sparkles } from "lucide-react";
import type { LearningInsight } from "@/types/database";

const CATEGORY_LABEL: Record<LearningInsight["category"], string> = {
  transfer_gap: "Transfer gap",
  prerequisite_bottleneck: "Prerequisite bottleneck",
  retention_risk: "Retention risk",
  reasoning_pattern: "Reasoning pattern",
  momentum: "Momentum",
  synthesis: "Cross-platform synthesis",
};

const SEVERITY_STYLE: Record<LearningInsight["severity"], string> = {
  high: "border-rose-500/30 bg-rose-500/[0.06] text-rose-600 dark:text-rose-400",
  medium: "border-amber-500/30 bg-amber-500/[0.06] text-amber-600 dark:text-amber-400",
  info: "border-primary/30 bg-primary/[0.06] text-primary",
};

export default function InsightEnginePanel({
  insights,
  loading = false,
  compact = false,
}: {
  insights: LearningInsight[];
  loading?: boolean;
  compact?: boolean;
}) {
  const visible = compact ? insights.slice(0, 3) : insights;

  return (
    <section className="rounded-2xl border border-border bg-card p-5 sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.16em] text-primary">
            <Layers className="h-3 w-3" /> AHA Insight Engine
          </p>
          <h2 className="mt-1 text-[15.5px] font-medium tracking-[-0.015em]">
            Cross-platform intelligence from your real evidence
          </h2>
          <p className="mt-1 max-w-2xl text-[12px] leading-relaxed text-muted-foreground">
            Synthesizes sessions, diagnostics, Explain It Back, Misconception DNA, Knowledge Map, Exam Simulator,
            and Forgetting Radar — every insight links back to verifiable records.
          </p>
        </div>
        {compact && (
          <Link
            to="/cognitive-twin"
            className="inline-flex items-center gap-1 text-[12px] font-medium text-primary hover:underline"
          >
            Full Cognitive Twin <ArrowRight className="h-3 w-3" />
          </Link>
        )}
      </div>

      {loading ? (
        <div className="mt-4 grid gap-3 md:grid-cols-2">
          {[0, 1].map((i) => (
            <div key={i} className="h-36 skeleton rounded-xl border border-border bg-secondary/40" />
          ))}
        </div>
      ) : visible.length === 0 ? (
        <div className="mt-4 rounded-xl border border-dashed border-border p-6 text-center">
          <Compass className="mx-auto h-5 w-5 text-muted-foreground" />
          <p className="mt-2 text-[13px] font-medium">No cross-feature insights yet</p>
          <p className="mx-auto mt-1 max-w-md text-[12px] text-muted-foreground">
            Complete a diagnostic session, Explain It Back, or timed exam and AHA will connect patterns across
            your entire workspace here.
          </p>
        </div>
      ) : (
        <div className={`mt-4 grid gap-3 ${compact ? "lg:grid-cols-3" : "md:grid-cols-2"}`}>
          {visible.map((item, idx) => (
            <article
              key={`${item.title}-${idx}`}
              className="flex flex-col justify-between rounded-xl border border-border bg-background/60 p-4"
            >
              <div>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span
                    className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 font-mono text-[9px] uppercase tracking-[0.1em] ${SEVERITY_STYLE[item.severity]}`}
                  >
                    {item.severity === "high" ? (
                      <AlertTriangle className="h-2.5 w-2.5" />
                    ) : item.severity === "info" ? (
                      <CheckCircle2 className="h-2.5 w-2.5" />
                    ) : (
                      <Sparkles className="h-2.5 w-2.5" />
                    )}
                    {CATEGORY_LABEL[item.category]}
                  </span>
                </div>

                <h3 className="mt-2.5 text-[13.5px] font-medium leading-snug">{item.title}</h3>
                <p className="mt-1.5 text-[12px] leading-relaxed text-muted-foreground">{item.explanation}</p>

                {item.evidence.length > 0 && (
                  <ul className="mt-3 space-y-1 border-t border-border/70 pt-2.5">
                    {item.evidence.slice(0, 3).map((ev, i) => (
                      <li key={i} className="flex items-start gap-1.5 text-[11px] text-muted-foreground">
                        <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-primary/70" />
                        <span>{ev}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              <div className="mt-3.5 flex flex-wrap items-center justify-between gap-2 border-t border-border/70 pt-3">
                <div className="flex flex-wrap gap-1">
                  {item.related_concepts.slice(0, 2).map((c) => (
                    <span
                      key={c}
                      className="rounded-md border border-border bg-card px-1.5 py-0.5 text-[10px] text-muted-foreground"
                    >
                      {c}
                    </span>
                  ))}
                </div>
                {item.recommended_action?.label && (
                  <Link
                    to={(item.recommended_action.route || "/learn") as "/learn"}
                    search={
                      item.recommended_action.concept
                        ? {
                            subject: item.recommended_action.subject,
                            concept: item.recommended_action.concept,
                          }
                        : {}
                    }
                    className="inline-flex items-center gap-1 text-[11.5px] font-medium text-primary hover:underline"
                  >
                    {item.recommended_action.label} <ArrowRight className="h-3 w-3" />
                  </Link>
                )}
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
