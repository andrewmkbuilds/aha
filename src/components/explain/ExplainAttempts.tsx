import { formatDate } from "@/lib/aha";
import type { ExplanationAttempt } from "@/types/database";

export default function ExplainAttempts({
  attempts = [],
  activeId,
  onView,
}: {
  attempts?: ExplanationAttempt[];
  activeId?: string;
  onView: (attempt: ExplanationAttempt) => void;
}) {
  if (!attempts.length) return null;

  return (
    <section className="rounded-2xl border border-border bg-card p-5">
      <div className="flex items-center justify-between">
        <h3 className="text-[13px] font-medium">Previous attempts</h3>
        <span className="text-[10.5px] text-muted-foreground">{attempts.length} saved</span>
      </div>
      <div className="mt-3 space-y-1">
        {attempts.map((a) => (
          <button
            key={a.id}
            type="button"
            onClick={() => onView(a)}
            className={`flex w-full items-center justify-between gap-3 rounded-lg border px-3 py-2 text-left transition-colors ${
              activeId === a.id
                ? "border-primary/50 bg-primary/8"
                : "border-transparent hover:border-border hover:bg-secondary/60"
            }`}
          >
            <span className="min-w-0">
              <span className="block text-[12px] font-medium">Attempt {a.attempt_number}</span>
              <span className="mt-0.5 block truncate text-[10.5px] text-muted-foreground">
                {formatDate(a.created_at)} · {a.response?.trim().split(/\s+/).length || 0} words
              </span>
            </span>
            <span className="shrink-0 text-[12px] font-medium tnum">{Math.round(a.overall || 0)}%</span>
          </button>
        ))}
      </div>
    </section>
  );
}
