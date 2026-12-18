import { Check, CircleDot } from "lucide-react";
import ChartCard from "@/components/analytics/ChartCard";
import type { Misconception } from "@/types/database";

export default function MisconceptionList({ misconceptions }: { misconceptions: Misconception[] }) {
  const grouped = new Map<string, { description: string; concept: string; total: number; open: number }>();
  misconceptions.forEach((m) => {
    const key = (m.description || "").trim().toLowerCase();
    if (!key) return;
    const entry = grouped.get(key) || {
      description: m.description,
      concept: m.concept,
      total: 0,
      open: 0,
    };
    entry.total += 1;
    if (!m.resolved) entry.open += 1;
    grouped.set(key, entry);
  });

  const rows = [...grouped.values()].sort((a, b) => b.open - a.open || b.total - a.total).slice(0, 6);

  return (
    <ChartCard
      title="Most common misconceptions"
      subtitle="Grouped from every diagnosis and wrong answer AHA has recorded for you."
      empty={rows.length === 0 ? "No misconceptions recorded yet — that is a good sign." : null}
    >
      <div className="space-y-2">
        {rows.map((r) => (
          <div key={r.description} className="rounded-xl border border-border p-3">
            <div className="flex items-start justify-between gap-3">
              <p className="text-[12.5px] leading-relaxed">{r.description}</p>
              <span
                className={`shrink-0 rounded-full border px-2 py-0.5 font-mono text-[9px] uppercase tracking-[0.1em] ${
                  r.open
                    ? "border-amber-500/30 bg-amber-500/8 text-amber-600 dark:text-amber-400"
                    : "border-emerald-500/30 bg-emerald-500/8 text-emerald-600 dark:text-emerald-400"
                }`}
              >
                {r.open ? "open" : "resolved"}
              </span>
            </div>
            <p className="mt-1.5 flex items-center gap-2 text-[10.5px] text-muted-foreground">
              <span className="inline-flex items-center gap-1">
                {r.open ? <CircleDot className="h-2.5 w-2.5" /> : <Check className="h-2.5 w-2.5" />}
                {r.total} time{r.total === 1 ? "" : "s"}
              </span>
              <span>· {r.concept}</span>
            </p>
          </div>
        ))}
      </div>
    </ChartCard>
  );
}
