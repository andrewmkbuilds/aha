export type LearnStepKey = "diagnose" | "identify" | "rebuild" | "challenge" | "verify" | "summary";

const STEPS = ["Diagnose", "Identify", "Rebuild", "Challenge", "Verify", "Track"] as const;

const INDEX_BY_STEP: Record<LearnStepKey, number> = {
  diagnose: 0,
  identify: 1,
  rebuild: 2,
  challenge: 3,
  verify: 4,
  summary: 5,
};

export default function PhaseStepper({ step }: { step: LearnStepKey }) {
  const current = INDEX_BY_STEP[step] ?? 0;

  return (
    <div className="flex items-center gap-1 overflow-x-auto no-scrollbar">
      {STEPS.map((s, i) => {
        const done = i < current;
        const active = i === current;
        return (
          <div key={s} className="flex shrink-0 items-center gap-1">
            <div
              className={`flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] transition-colors ${
                active
                  ? "bg-primary/12 font-medium text-primary"
                  : done
                    ? "text-foreground/75"
                    : "text-muted-foreground/60"
              }`}
            >
              <span
                className={`grid h-4 w-4 place-items-center rounded-full font-mono text-[8.5px] ${
                  active
                    ? "bg-primary text-white"
                    : done
                      ? "bg-emerald-500/15 text-emerald-500"
                      : "bg-secondary text-muted-foreground"
                }`}
              >
                {done ? "✓" : i + 1}
              </span>
              {s}
            </div>
            {i < STEPS.length - 1 && <span className="h-px w-2 bg-border" />}
          </div>
        );
      })}
    </div>
  );
}
