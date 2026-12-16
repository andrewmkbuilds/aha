const STEPS = ["Diagnose", "Identify", "Rebuild", "Challenge", "Verify", "Track"];

export default function PhaseStepper({ step }) {
  const current = {
    diagnose: 0,
    identify: 1,
    rebuild: 2,
    challenge: 3,
    verify: 4,
    summary: 5,
  }[step];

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
                  ? "bg-[#8B5CF6]/12 font-medium text-[#8B5CF6]"
                  : done
                    ? "text-foreground/70"
                    : "text-muted-foreground/60"
              }`}
            >
              <span
                className={`grid h-4 w-4 place-items-center rounded-full font-mono text-[8.5px] ${
                  active
                    ? "bg-[#8B5CF6] text-white"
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