import { Dna } from "lucide-react";
import { useMemo, useState } from "react";
import PatternCard from "@/components/understanding/PatternCard";
import { PATTERN_STATUS } from "@/lib/aha";
import type { MisconceptionPattern, PatternStatus } from "@/types/database";

const FILTERS = [
  { key: "open" as const, label: "Open" },
  { key: "all" as const, label: "All" },
  { key: "resolved" as const, label: "Resolved" },
];

export default function DnaPanel({
  patterns = [],
  counts = { active: 0, recurring: 0, resolved: 0 },
}: {
  patterns?: MisconceptionPattern[];
  counts?: { active?: number; recurring?: number; resolved?: number };
}) {
  const [filter, setFilter] = useState<"open" | "all" | "resolved">("open");

  const visible = useMemo(() => {
    const list = patterns.filter((p) => {
      if (filter === "open") return p.status !== "resolved";
      if (filter === "resolved") return p.status === "resolved";
      return true;
    });
    return [...list].sort((a, b) => (b.frequency || 1) - (a.frequency || 1));
  }, [patterns, filter]);

  const top = useMemo(
    () =>
      patterns
        .filter((p) => p.status !== "resolved")
        .sort((a, b) => (b.frequency || 1) - (a.frequency || 1))
        .slice(0, 5),
    [patterns],
  );
  const maxFrequency = Math.max(1, ...top.map((p) => p.frequency || 1));

  const counters: ReadonlyArray<{ key: PatternStatus; label: string; value: number }> = [
    { key: "active", label: "Active", value: counts.active || 0 },
    { key: "recurring", label: "Recurring", value: counts.recurring || 0 },
    { key: "resolved", label: "Resolved", value: counts.resolved || 0 },
  ];

  return (
    <section id="dna" className="rounded-2xl border border-border bg-card p-5 sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="flex items-center gap-2 text-[15px] font-medium tracking-[-0.01em]">
            <Dna className="h-4 w-4 text-primary" /> Misconception DNA
          </h2>
          <p className="mt-1 max-w-xl text-[11.5px] leading-relaxed text-muted-foreground">
            The recurring patterns behind your wrong answers, each one stored with the answer that showed it.
          </p>
        </div>
        <div className="flex gap-1.5">
          {FILTERS.map((f) => (
            <button
              key={f.key}
              type="button"
              onClick={() => setFilter(f.key)}
              className={`rounded-full border px-2.5 py-1 text-[11px] transition-colors ${
                filter === f.key
                  ? "border-primary bg-primary/10 font-medium"
                  : "border-border text-muted-foreground hover:border-primary/40"
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      <div className="mt-4 grid grid-cols-3 gap-2">
        {counters.map((c) => (
          <div key={c.key} className="rounded-xl border border-border px-3 py-2.5">
            <p className="font-mono text-[9px] uppercase tracking-[0.12em] text-muted-foreground">
              {c.label}
            </p>
            <p
              className="mt-1 text-[19px] font-medium leading-none tnum"
              style={{ color: PATTERN_STATUS[c.key].hex }}
            >
              {c.value}
            </p>
          </div>
        ))}
      </div>

      {top.length > 0 && (
        <div className="mt-4 rounded-xl border border-border p-4">
          <p className="font-mono text-[9px] uppercase tracking-[0.12em] text-muted-foreground">
            Most repeated
          </p>
          <div className="mt-2.5 space-y-2">
            {top.map((p) => (
              <div key={p.id} className="flex items-center gap-3">
                <span className="w-[42%] shrink-0 truncate text-[11.5px]">{p.name}</span>
                <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-secondary">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-[#8B5CF6] to-[#22D3EE]"
                    style={{ width: `${((p.frequency || 1) / maxFrequency) * 100}%` }}
                  />
                </div>
                <span className="w-8 shrink-0 text-right text-[11px] text-muted-foreground tnum">
                  {p.frequency || 1}×
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {visible.length === 0 ? (
        <div className="mt-4 rounded-xl border border-dashed border-border p-8 text-center">
          <p className="text-[13px] font-medium">
            {patterns.length === 0 ? "No misconception patterns yet" : "Nothing matches this filter"}
          </p>
          <p className="mx-auto mt-1.5 max-w-sm text-[12px] leading-relaxed text-muted-foreground">
            {patterns.length === 0
              ? "Patterns are built from your diagnosed answers after a session, never invented. Finish one session and they appear here."
              : filter === "resolved"
                ? "No resolved patterns yet. Switch the filter to see your open patterns."
                : "No open patterns right now. Switch the filter to see your resolved patterns."}
          </p>
        </div>
      ) : (
        <div className="mt-4 grid gap-3 md:grid-cols-2">
          {visible.map((p) => (
            <PatternCard key={p.id} pattern={p} />
          ))}
        </div>
      )}

      <p className="mt-4 text-[10.5px] leading-relaxed text-muted-foreground">
        Each pattern keeps its supporting answers, first and last observation, and whether it was closed by a
        verified mastery session. Patterns marked “from diagnosis” come straight from your stored answers; “AI
        interpretation” ones were named by AHA from the same evidence.
      </p>
    </section>
  );
}
