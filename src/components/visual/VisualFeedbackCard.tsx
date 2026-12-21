import { motion } from "framer-motion";
import { AlertTriangle, CheckCircle2, RotateCcw, Sparkles, XCircle } from "lucide-react";
import type { VisualFeedbackResult } from "@/lib/visualEngine";
import { btnGhost } from "@/lib/ui";

interface Props {
  feedback: VisualFeedbackResult;
  onRetry?: () => void;
  retryLabel?: string;
}

const VERDICT_META: Record<
  VisualFeedbackResult["verdict"],
  { label: string; ring: string; badge: string; bar: string }
> = {
  mastered: {
    label: "Verified visually",
    ring: "border-emerald-500/35 bg-emerald-500/[0.06]",
    badge: "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400",
    bar: "bg-emerald-500",
  },
  almost: {
    label: "Almost there",
    ring: "border-cyan-500/35 bg-cyan-500/[0.06]",
    badge: "bg-cyan-500/15 text-cyan-700 dark:text-cyan-300",
    bar: "bg-cyan-500",
  },
  misconception: {
    label: "Misconception pinpointed",
    ring: "border-rose-500/35 bg-rose-500/[0.06]",
    badge: "bg-rose-500/15 text-rose-600 dark:text-rose-400",
    bar: "bg-rose-500",
  },
  needs_review: {
    label: "Needs visual rebuild",
    ring: "border-amber-500/35 bg-amber-500/[0.06]",
    badge: "bg-amber-500/15 text-amber-700 dark:text-amber-300",
    bar: "bg-amber-500",
  },
};

/**
 * Replaces dense feedback paragraphs with visual progress rings,
 * side-by-side mistake vs correction comparisons, and one-click retry.
 */
export default function VisualFeedbackCard({ feedback, onRetry, retryLabel = "Attempt correction" }: Props) {
  const meta = VERDICT_META[feedback.verdict];
  const score = Math.max(0, Math.min(100, Math.round(feedback.score)));

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.22 }}
      className={`rounded-2xl border p-4 sm:p-5 ${meta.ring}`}
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 font-mono text-[10px] uppercase tracking-[0.1em] ${meta.badge}`}>
              <Sparkles className="h-3 w-3" /> {meta.label}
            </span>
            <span className="rounded-full border border-border bg-background/70 px-2 py-0.5 font-mono text-[9.5px] uppercase text-muted-foreground">
              {feedback.source === "live_ai" ? "Live AI Feedback" : "Instant Visual Evaluator"}
            </span>
          </div>
          <h4 className="text-[15px] font-medium tracking-[-0.015em] text-foreground">{feedback.headline}</h4>
          <p className="text-[12.5px] text-muted-foreground">{feedback.shortTakeaway}</p>
        </div>

        <div className="flex items-center gap-3">
          <div className="text-right">
            <p className="font-mono text-[9px] uppercase tracking-[0.14em] text-muted-foreground">Accuracy</p>
            <p className="text-[24px] font-semibold leading-none tracking-[-0.03em] tnum">{score}%</p>
          </div>
          <div className="h-11 w-11 shrink-0">
            <svg viewBox="0 0 44 44" className="h-full w-full -rotate-90" aria-hidden="true">
              <circle cx="22" cy="22" r="17" fill="none" stroke="hsl(var(--border))" strokeWidth="4" />
              <circle
                cx="22"
                cy="22"
                r="17"
                fill="none"
                stroke={
                  feedback.verdict === "mastered"
                    ? "#10B981"
                    : feedback.verdict === "almost"
                      ? "#06B6D4"
                      : feedback.verdict === "misconception"
                        ? "#F43F5E"
                        : "#F59E0B"
                }
                strokeWidth="4"
                strokeLinecap="round"
                strokeDasharray={`${(score / 100) * 106.8} 106.8`}
              />
            </svg>
          </div>
        </div>
      </div>

      {/* Visual Mastery Bar */}
      <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-border/60">
        <motion.div
          initial={{ width: 0 }}
          animate={{ width: `${score}%` }}
          transition={{ duration: 0.4, ease: "easeOut" }}
          className={`h-full rounded-full ${meta.bar}`}
        />
      </div>

      {/* Side-by-side Visual Reasoning Breakdown */}
      {feedback.stepDiffs.length > 0 && (
        <div className="mt-4 space-y-2">
          <p className="font-mono text-[9.5px] uppercase tracking-[0.14em] text-muted-foreground">
            Side-by-side step &amp; reasoning comparison
          </p>
          <div className="grid gap-2">
            {feedback.stepDiffs.map((diff, idx) => {
              const ok = diff.status === "correct";
              const missing = diff.status === "missing";
              return (
                <div
                  key={`${diff.stepLabel}-${idx}`}
                  className={`rounded-xl border p-3 ${
                    ok
                      ? "border-emerald-500/25 bg-background/80"
                      : missing
                        ? "border-amber-500/30 bg-background/80"
                        : "border-rose-500/30 bg-background/80"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 text-[12px] font-medium text-foreground">
                      {ok ? (
                        <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" />
                      ) : missing ? (
                        <AlertTriangle className="h-3.5 w-3.5 text-amber-500" />
                      ) : (
                        <XCircle className="h-3.5 w-3.5 text-rose-500" />
                      )}
                      {diff.stepLabel}
                    </span>
                    <span className="font-mono text-[9.5px] uppercase text-muted-foreground">{diff.status}</span>
                  </div>

                  <div className="mt-2 grid gap-2 sm:grid-cols-2">
                    <div
                      className={`rounded-lg border px-2.5 py-1.5 text-[11.5px] ${
                        ok
                          ? "border-emerald-500/20 bg-emerald-500/[0.06] text-foreground"
                          : "border-rose-500/25 bg-rose-500/[0.06] text-rose-700 dark:text-rose-300"
                      }`}
                    >
                      <span className="block font-mono text-[9px] uppercase tracking-[0.1em] opacity-75">Your move</span>
                      <span className="font-medium">{diff.studentValue || "—"}</span>
                    </div>
                    <div className="rounded-lg border border-emerald-500/25 bg-emerald-500/[0.06] px-2.5 py-1.5 text-[11.5px] text-emerald-800 dark:text-emerald-300">
                      <span className="block font-mono text-[9px] uppercase tracking-[0.1em] opacity-75">
                        Correct model
                      </span>
                      <span className="font-medium">{diff.correctValue}</span>
                    </div>
                  </div>
                  {diff.note && <p className="mt-1.5 text-[11.5px] text-muted-foreground">{diff.note}</p>}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {onRetry && (
        <div className="mt-4 flex justify-end">
          <button type="button" onClick={onRetry} className={`${btnGhost} h-8 px-3 text-[12px]`}>
            <RotateCcw className="h-3.5 w-3.5" /> {retryLabel}
          </button>
        </div>
      )}
    </motion.div>
  );
}
