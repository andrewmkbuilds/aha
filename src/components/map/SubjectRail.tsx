import { masteryMeta } from "@/lib/aha";

export interface SubjectSummary {
  name: string;
  total: number;
  mastery: number;
}

export default function SubjectRail({
  subjects,
  active,
  onSelect,
}: {
  subjects: SubjectSummary[];
  active: string | null;
  onSelect: (name: string) => void;
}) {
  return (
    <div className="flex gap-1.5 overflow-x-auto pb-1 no-scrollbar lg:flex-col lg:overflow-visible lg:pb-0">
      {subjects.map((s) => {
        const on = s.name === active;
        return (
          <button
            key={s.name}
            type="button"
            onClick={() => onSelect(s.name)}
            className={`flex min-w-[150px] shrink-0 items-center justify-between gap-2 rounded-xl border px-3 py-2.5 text-left transition-colors lg:min-w-0 ${
              on ? "border-primary/50 bg-primary/8" : "border-border bg-card hover:border-primary/30"
            }`}
          >
            <span className="min-w-0">
              <span className={`block truncate text-[12.5px] ${on ? "font-medium" : ""}`}>{s.name}</span>
              <span className="mt-0.5 block text-[10.5px] text-muted-foreground">
                {s.total} concept{s.total === 1 ? "" : "s"}
              </span>
            </span>
            <span
              className="shrink-0 text-[11px] font-medium tnum"
              style={{
                color: masteryMeta(
                  s.mastery >= 80 ? "mastered" : s.mastery >= 40 ? "learning" : "needs_improvement",
                ).hex,
              }}
            >
              {s.mastery}%
            </span>
          </button>
        );
      })}
    </div>
  );
}
