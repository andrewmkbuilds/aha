import { Link } from "@tanstack/react-router";
import { AlertTriangle, ArrowRight, Check, Lightbulb, MessageSquare, RefreshCw } from "lucide-react";
import MasteryRing from "@/components/learn/MasteryRing";
import { btnGhost, btnPrimary } from "@/lib/ui";
import type { ExplanationAttempt } from "@/types/database";

const SCORES = [
  { key: "accuracy" as const, label: "Conceptual accuracy", color: "#8B5CF6" },
  { key: "reasoning" as const, label: "Logical reasoning", color: "#6366F1" },
  { key: "application" as const, label: "Application", color: "#22D3EE" },
  { key: "completeness" as const, label: "Completeness", color: "#F59E0B" },
  { key: "clarity" as const, label: "Clarity", color: "#10B981" },
];

export default function ExplainResult({
  attempt,
  onRetry,
}: {
  attempt: ExplanationAttempt;
  onRetry: () => void;
}) {
  const overall = Math.round(attempt.overall || 0);

  return (
    <div className="space-y-4">
      <div className="rounded-2xl border border-border bg-card p-5 sm:p-6">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-muted-foreground">
              Attempt {attempt.attempt_number} · {(attempt.mode || "written").replace(/_/g, " ")} · evaluated
            </p>
            <h2 className="mt-2 text-[20px] font-medium tracking-[-0.02em]">{attempt.concept}</h2>
            <p className="mt-1 text-[11.5px] text-muted-foreground">{attempt.subject}</p>
            {attempt.feedback && (
              <p className="mt-3 max-w-xl text-[13px] leading-relaxed text-muted-foreground">
                {attempt.feedback}
              </p>
            )}
          </div>
          <MasteryRing value={overall} size={104} label="overall" />
        </div>

        <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {SCORES.map((s) => {
            const val = Math.round(Number(attempt[s.key] ?? (s.key === "completeness" ? attempt.overall : 0)));
            return (
              <div key={s.key}>
                <div className="flex items-center justify-between text-[11.5px]">
                  <span className="text-muted-foreground">{s.label}</span>
                  <span className="tnum font-medium">{val}%</span>
                </div>
                <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-secondary">
                  <div
                    className="h-full rounded-full transition-all duration-700"
                    style={{ width: `${val}%`, background: s.color }}
                  />
                </div>
              </div>
            );
          })}
        </div>

        <div className="mt-5 flex flex-wrap gap-2">
          <button type="button" onClick={onRetry} className={btnPrimary}>
            <RefreshCw className="h-3.5 w-3.5" /> Try again
          </button>
          <Link
            to="/learn"
            search={{ subject: attempt.subject, concept: attempt.concept }}
            className={btnGhost}
          >
            Learn this concept <ArrowRight className="h-3.5 w-3.5" />
          </Link>
          <Link to="/understanding" className={`${btnGhost} h-10`}>
            <MessageSquare className="h-3.5 w-3.5" /> Understanding engine
          </Link>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="rounded-2xl border border-emerald-500/25 bg-card p-5">
          <p className="flex items-center gap-1.5 font-mono text-[9.5px] uppercase tracking-[0.14em] text-emerald-600 dark:text-emerald-400">
            <Check className="h-3.5 w-3.5" /> Correct reasoning &amp; strengths
          </p>
          <ul className="mt-3 space-y-2">
            {[...(attempt.correct_reasoning || []), ...(attempt.strengths || [])].length ? (
              [...(attempt.correct_reasoning || []), ...(attempt.strengths || [])].map((s, i) => (
                <li key={i} className="text-[12.5px] leading-relaxed text-muted-foreground">
                  • {s}
                </li>
              ))
            ) : (
              <li className="text-[12.5px] text-muted-foreground">Nothing specific stood out yet.</li>
            )}
          </ul>
        </div>

        <div className="rounded-2xl border border-amber-500/25 bg-card p-5">
          <p className="flex items-center gap-1.5 font-mono text-[9.5px] uppercase tracking-[0.14em] text-amber-600 dark:text-amber-400">
            <AlertTriangle className="h-3.5 w-3.5" /> Missing concepts &amp; gaps
          </p>
          <ul className="mt-3 space-y-2">
            {(attempt.gaps || []).length ? (
              attempt.gaps.map((s, i) => (
                <li key={i} className="text-[12.5px] leading-relaxed text-muted-foreground">
                  • {s}
                </li>
              ))
            ) : (
              <li className="text-[12.5px] text-muted-foreground">No major concept omissions detected.</li>
            )}
          </ul>
        </div>
      </div>

      {((attempt.missing_reasoning || []).length > 0 ||
        (attempt.incorrect_assumptions || []).length > 0 ||
        (attempt.suggestions || []).length > 0) && (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {(attempt.incorrect_assumptions || []).length > 0 && (
            <div className="rounded-2xl border border-rose-500/25 bg-rose-500/5 p-5">
              <p className="font-mono text-[9.5px] uppercase tracking-[0.14em] text-rose-500">
                Exact incorrect / unsupported statements
              </p>
              <ul className="mt-2.5 space-y-1.5">
                {attempt.incorrect_assumptions.map((m, i) => (
                  <li key={i} className="text-[12px] leading-relaxed text-muted-foreground">
                    • {m}
                  </li>
                ))}
              </ul>
            </div>
          )}
          {(attempt.missing_reasoning || []).length > 0 && (
            <div className="rounded-2xl border border-border bg-card p-5">
              <p className="font-mono text-[9.5px] uppercase tracking-[0.14em] text-muted-foreground">
                Missing reasoning steps
              </p>
              <ul className="mt-2.5 space-y-1.5">
                {attempt.missing_reasoning.map((m, i) => (
                  <li key={i} className="text-[12px] leading-relaxed text-muted-foreground">
                    • {m}
                  </li>
                ))}
              </ul>
            </div>
          )}
          {(attempt.suggestions || []).length > 0 && (
            <div className="rounded-2xl border border-primary/25 bg-primary/[0.04] p-5">
              <p className="flex items-center gap-1.5 font-mono text-[9.5px] uppercase tracking-[0.14em] text-primary">
                <Lightbulb className="h-3 w-3" /> Suggestions for improvement
              </p>
              <ul className="mt-2.5 space-y-1.5">
                {(attempt.suggestions || []).map((s, i) => (
                  <li key={i} className="text-[12px] leading-relaxed text-muted-foreground">
                    • {s}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
