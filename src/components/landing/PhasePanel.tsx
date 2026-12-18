import { AlertTriangle, Check, ChevronRight, Lightbulb, Sparkles } from "lucide-react";
import type { PreviewPhaseId } from "@/components/landing/phase-content";

function Ring({ value }: { value: number }) {
  const r = 26;
  const c = 2 * Math.PI * r;
  return (
    <div className="relative h-[72px] w-[72px] shrink-0">
      <svg viewBox="0 0 64 64" className="h-full w-full -rotate-90">
        <circle
          cx="32"
          cy="32"
          r={r}
          fill="none"
          stroke="currentColor"
          strokeWidth="4"
          className="text-border"
        />
        <circle
          cx="32"
          cy="32"
          r={r}
          fill="none"
          stroke="url(#aha-ring)"
          strokeWidth="4"
          strokeLinecap="round"
          strokeDasharray={`${(value / 100) * c} ${c}`}
        />
        <defs>
          <linearGradient id="aha-ring" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#8B5CF6" />
            <stop offset="100%" stopColor="#22D3EE" />
          </linearGradient>
        </defs>
      </svg>
      <span className="absolute inset-0 grid place-items-center text-[15px] font-semibold tnum">
        {value}%
      </span>
    </div>
  );
}

const OPTIONS = ["x = 3", "x = 7", "x = 5.67", "x = 9"];

export default function PhasePanel({ phase }: { phase: PreviewPhaseId }) {
  if (phase === "diagnose") {
    return (
      <div className="space-y-4">
        <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-muted-foreground">
          Diagnostic · 2 of 4
        </p>
        <p className="text-[15px] font-medium leading-snug">Solve 3x + 4 = 13 for x.</p>
        <div className="grid gap-2">
          {OPTIONS.map((o, i) => (
            <div
              key={o}
              className={`flex items-center justify-between rounded-xl border px-3.5 py-2.5 text-[13.5px] ${
                i === 1
                  ? "border-primary/60 bg-primary/10 text-foreground"
                  : "border-border text-muted-foreground"
              }`}
            >
              <span>{o}</span>
              {i === 1 && (
                <span className="font-mono text-[9.5px] uppercase tracking-[0.14em] text-primary">
                  your answer
                </span>
              )}
            </div>
          ))}
        </div>
        <p className="text-[12px] leading-relaxed text-muted-foreground">
          No marks and no timer. AHA is reading your reasoning, not scoring you.
        </p>
      </div>
    );
  }

  if (phase === "identify") {
    return (
      <div className="space-y-4">
        <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-muted-foreground">Diagnosis</p>
        <div className="rounded-xl border border-border bg-secondary/50 px-3.5 py-2.5 font-mono text-[12px] text-muted-foreground">
          3x + 4 = 13 → 3x = 17
        </div>
        <div className="flex gap-3 rounded-xl border border-amber-500/30 bg-amber-500/8 p-3.5">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-500" />
          <p className="text-[13px] leading-relaxed text-foreground">
            You added 4 instead of subtracting it. You isolated x correctly — the inverse operation is the
            step that broke.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/8 px-2.5 py-1 text-[11px] text-emerald-600 dark:text-emerald-400">
            <Check className="h-3 w-3" /> Numbers identified
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-500/30 bg-amber-500/8 px-2.5 py-1 text-[11px] text-amber-600 dark:text-amber-400">
            <AlertTriangle className="h-3 w-3" /> Inverse operations — gap
          </span>
        </div>
      </div>
    );
  }

  if (phase === "rebuild") {
    return (
      <div className="space-y-3">
        <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-muted-foreground">
          Rebuild · step by step
        </p>
        {[
          { t: "Undo the addition first", d: "13 − 4 = 9, so 3x = 9." },
          { t: "Then undo the multiplication", d: "9 ÷ 3 = 3, so x = 3." },
          { t: "Check it back", d: "3(3) + 4 = 13 ✓" },
        ].map((s, i) => (
          <div key={s.t} className="flex gap-3 rounded-xl border border-border p-3">
            <span className="grid h-5 w-5 shrink-0 place-items-center rounded-full bg-primary/12 font-mono text-[10px] text-primary">
              {i + 1}
            </span>
            <div>
              <p className="text-[13px] font-medium">{s.t}</p>
              <p className="mt-0.5 text-[12.5px] text-muted-foreground">{s.d}</p>
            </div>
          </div>
        ))}
        <p className="text-[12px] leading-relaxed text-muted-foreground">
          AHA asks you to explain the step back before it moves on.
        </p>
      </div>
    );
  }

  if (phase === "challenge") {
    return (
      <div className="space-y-4">
        <div className="flex items-center justify-between gap-2">
          <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-muted-foreground">
            Challenge · 3 of 4
          </p>
          <span className="rounded-full border border-[#6366F1]/30 bg-[#6366F1]/10 px-2.5 py-1 font-mono text-[9.5px] uppercase tracking-[0.12em] text-[#6366F1]">
            difficulty rising
          </span>
        </div>
        <p className="text-[15px] font-medium leading-snug">Solve 5x − 7 = 18 for x.</p>
        <div className="flex items-start gap-2.5 rounded-xl border border-[#22D3EE]/30 bg-[#22D3EE]/8 p-3">
          <Lightbulb className="mt-0.5 h-4 w-4 shrink-0 text-[#0891B2] dark:text-[#22D3EE]" />
          <p className="text-[12.5px] leading-relaxed text-foreground">
            Hint: the −7 is the first thing to undo, not the 5.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11.5px] text-muted-foreground">
          <span>2 correct</span>
          <span>·</span>
          <span>1 hint used</span>
          <span>·</span>
          <span>42s</span>
        </div>
      </div>
    );
  }

  if (phase === "verify") {
    return (
      <div className="space-y-4">
        <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-muted-foreground">
          Verification · transfer
        </p>
        <div className="flex flex-col gap-4 rounded-xl border border-border p-3.5 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <p className="text-[13.5px] font-medium leading-snug">
              A phone plan costs $7 plus $5 per GB. You paid $32. How many GB did you use?
            </p>
            <p className="mt-2 text-[12px] text-muted-foreground">
              Same idea, a context you have never seen.
            </p>
          </div>
          <Ring value={84} />
        </div>
        <div className="flex items-center gap-2 rounded-xl border border-emerald-500/30 bg-emerald-500/8 px-3 py-2.5 text-[12.5px] text-emerald-600 dark:text-emerald-400">
          <Check className="h-3.5 w-3.5 shrink-0" /> Applied the inverse operation without prompting
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-muted-foreground">
        Track · profile updated
      </p>
      {[
        { k: "Mastered", v: "Inverse operations", tone: "text-emerald-600 dark:text-emerald-400" },
        { k: "Still open", v: "Distributing negatives", tone: "text-amber-600 dark:text-amber-400" },
        { k: "Next step", v: "Two-step inequalities", tone: "text-primary" },
      ].map((r) => (
        <div
          key={r.k}
          className="flex items-center justify-between gap-2 rounded-xl border border-border px-3.5 py-2.5"
        >
          <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-muted-foreground">
            {r.k}
          </span>
          <span className={`text-right text-[13px] font-medium ${r.tone}`}>{r.v}</span>
        </div>
      ))}
      <div className="flex items-center gap-2 pt-1 text-[12px] text-muted-foreground">
        <Sparkles className="h-3.5 w-3.5 text-primary" /> Saved to your knowledge map
        <ChevronRight className="h-3.5 w-3.5" />
      </div>
    </div>
  );
}
