import { masteryMeta, relativeDate } from "@/lib/aha";
import type { Concept } from "@/types/database";

export default function TopicGroup({
  topic,
  concepts,
  selectedId,
  onSelect,
}: {
  topic: string;
  concepts: Concept[];
  selectedId: string | null;
  onSelect: (c: Concept) => void;
}) {
  return (
    <div className="relative pl-5">
      <span className="absolute bottom-3 left-0 top-3 w-px bg-border" aria-hidden="true" />
      <div className="flex items-center gap-2">
        <span
          className="absolute left-[-2px] top-[13px] h-1.5 w-1.5 rounded-full bg-primary"
          aria-hidden="true"
        />
        <p className="font-mono text-[9.5px] uppercase tracking-[0.14em] text-muted-foreground">{topic}</p>
      </div>
      <div className="mt-2 grid gap-1.5 sm:grid-cols-2">
        {concepts.map((c) => {
          const meta = masteryMeta(c.mastery_status);
          const on = selectedId === c.id;
          return (
            <button
              key={c.id}
              type="button"
              onClick={() => onSelect(c)}
              className={`group flex items-center justify-between gap-2 rounded-xl border px-3 py-2.5 text-left transition-colors ${
                on ? "border-primary/60 bg-primary/8" : "border-border bg-card hover:border-primary/30"
              }`}
            >
              <span className="flex min-w-0 items-center gap-2">
                <span
                  className="h-2 w-2 shrink-0 rounded-full"
                  style={{ background: meta.hex, boxShadow: `0 0 0 3px ${meta.hex}22` }}
                />
                <span className="min-w-0">
                  <span className="block truncate text-[12.5px] font-medium">{c.name}</span>
                  <span className="mt-0.5 block truncate text-[10.5px] text-muted-foreground">
                    {meta.label} · {relativeDate(c.last_reviewed)}
                  </span>
                </span>
              </span>
              <span className="shrink-0 text-[11px] tnum" style={{ color: meta.hex }}>
                {Math.round(c.mastery_score || 0)}%
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
