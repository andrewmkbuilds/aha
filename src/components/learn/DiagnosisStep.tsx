import { AlertTriangle, ArrowRight, Check, CircleDot } from "lucide-react";
import { btnPrimary } from "@/lib/ui";
import type { Diagnosis } from "@/types/database";

export default function DiagnosisStep({
  diagnosis,
  concept,
  onContinue,
}: {
  diagnosis: Diagnosis | null;
  concept: string;
  onContinue: () => void;
}) {
  const misconceptions = diagnosis?.misconceptions || [];
  const understood = diagnosis?.understood || [];
  const gaps = diagnosis?.gaps || [];

  return (
    <div className="space-y-4">
      <div className="rounded-2xl border border-border bg-card p-5 sm:p-6">
        <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-muted-foreground">Diagnosis</p>
        <h2 className="mt-3 text-[19px] font-medium tracking-[-0.02em]">
          {misconceptions.length ? "Here is exactly where it broke" : "You are closer than you think"}
        </h2>
        {diagnosis?.summary && (
          <p className="mt-2.5 max-w-2xl text-[13.5px] leading-relaxed text-muted-foreground">
            {diagnosis.summary}
          </p>
        )}

        {misconceptions.length > 0 && (
          <div className="mt-5 space-y-2.5">
            {misconceptions.map((m, i) => (
              <div key={i} className="rounded-xl border border-amber-500/30 bg-amber-500/6 p-4">
                <div className="flex items-start gap-2.5">
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-500" />
                  <div>
                    <p className="text-[13px] font-medium leading-relaxed">{m.description}</p>
                    {m.evidence && (
                      <p className="mt-2 border-l-2 border-amber-500/40 pl-3 font-mono text-[11.5px] leading-relaxed text-muted-foreground">
                        {m.evidence}
                      </p>
                    )}
                    <p className="mt-2 text-[10.5px] uppercase tracking-[0.12em] text-muted-foreground">
                      {m.concept}
                    </p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        <div className="mt-5 grid gap-3 sm:grid-cols-2">
          <div className="rounded-xl border border-emerald-500/25 bg-emerald-500/5 p-4">
            <p className="flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-[0.12em] text-emerald-600 dark:text-emerald-400">
              <Check className="h-3.5 w-3.5" /> Already solid
            </p>
            <ul className="mt-2.5 space-y-1.5">
              {understood.length ? (
                understood.map((u, i) => (
                  <li key={i} className="text-[12.5px] leading-relaxed text-muted-foreground">
                    {u}
                  </li>
                ))
              ) : (
                <li className="text-[12.5px] text-muted-foreground">Not enough evidence yet.</li>
              )}
            </ul>
          </div>

          <div className="rounded-xl border border-border p-4">
            <p className="flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-[0.12em] text-muted-foreground">
              <CircleDot className="h-3.5 w-3.5" /> Missing pieces
            </p>
            <ul className="mt-2.5 space-y-1.5">
              {gaps.length ? (
                gaps.map((g, i) => (
                  <li key={i} className="text-[12.5px] leading-relaxed text-muted-foreground">
                    {g}
                  </li>
                ))
              ) : (
                <li className="text-[12.5px] text-muted-foreground">No foundational gaps detected.</li>
              )}
            </ul>
          </div>
        </div>

        <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-[11.5px] text-muted-foreground">
            Next: AHA rebuilds {concept} from this exact point.
          </p>
          <button type="button" onClick={onContinue} className={btnPrimary}>
            Rebuild it with me <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
}
