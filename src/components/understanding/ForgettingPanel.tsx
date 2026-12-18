import { Radar } from "lucide-react";
import { useMemo, useState } from "react";
import StartConceptButton from "@/components/learn/StartConceptButton";
import { FORGETTING } from "@/lib/aha";
import type { ForgettingItem, ForgettingStatus } from "@/types/database";

const ORDER: ReadonlyArray<ForgettingStatus> = ["needs_review", "at_risk", "reinforce", "strong"];

export default function ForgettingPanel({ items = [] }: { items?: ForgettingItem[] }) {
  const [filter, setFilter] = useState<"all" | ForgettingStatus>("all");

  const grouped = useMemo(() => {
    const map: Record<ForgettingStatus, number> = { strong: 0, reinforce: 0, at_risk: 0, needs_review: 0 };
    items.forEach((i) => {
      map[i.status] = (map[i.status] || 0) + 1;
    });
    return map;
  }, [items]);

  const visible = items.filter((i) => filter === "all" || i.status === filter);

  return (
    <section id="radar" className="rounded-2xl border border-border bg-card p-5 sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="flex items-center gap-2 text-[15px] font-medium tracking-[-0.01em]">
            <Radar className="h-4 w-4 text-[#22D3EE]" /> Forgetting radar
          </h2>
          <p className="mt-1 max-w-xl text-[11.5px] leading-relaxed text-muted-foreground">
            A prediction of which concepts need reinforcing, based on when you last reviewed them and how you
            performed.
          </p>
        </div>
        <span className="rounded-full border border-[#22D3EE]/40 bg-[#22D3EE]/8 px-2.5 py-1 font-mono text-[9px] uppercase tracking-[0.12em] text-[#0891B2] dark:text-[#22D3EE]">
          prediction, not a measurement
        </span>
      </div>

      <div className="mt-4 grid grid-cols-2 gap-2 lg:grid-cols-4">
        {ORDER.map((key) => {
          const meta = FORGETTING[key];
          const active = filter === key;
          return (
            <button
              key={key}
              type="button"
              onClick={() => setFilter(active ? "all" : key)}
              className={`rounded-xl border px-3 py-2.5 text-left transition-colors ${
                active ? "border-primary/60 bg-primary/8" : "border-border hover:border-primary/30"
              }`}
            >
              <p className="flex items-center gap-1.5 text-[10px] text-muted-foreground">
                <span className="h-1.5 w-1.5 rounded-full" style={{ background: meta.hex }} />
                {meta.label}
              </p>
              <p className="mt-1 text-[19px] font-medium leading-none tnum" style={{ color: meta.hex }}>
                {grouped[key] || 0}
              </p>
            </button>
          );
        })}
      </div>

      {items.length === 0 ? (
        <div className="mt-4 rounded-xl border border-dashed border-border p-8 text-center">
          <p className="text-[13px] font-medium">Nothing to predict yet</p>
          <p className="mx-auto mt-1.5 max-w-sm text-[12px] leading-relaxed text-muted-foreground">
            The radar needs at least one studied concept. It appears after your first completed session.
          </p>
        </div>
      ) : visible.length === 0 ? (
        <div className="mt-4 rounded-xl border border-dashed border-border p-6 text-center">
          <p className="text-[12.5px] text-muted-foreground">
            No concepts match this filter.{" "}
            <button
              type="button"
              onClick={() => setFilter("all")}
              className="font-medium text-primary underline-offset-4 hover:underline"
            >
              Show all
            </button>
          </p>
        </div>
      ) : (
        <div className="mt-4 space-y-1.5">
          {visible.slice(0, 10).map((item) => {
            const meta = FORGETTING[item.status] || FORGETTING.reinforce;
            return (
              <div key={item.id} className="rounded-xl border border-border p-3.5">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="truncate text-[12.5px] font-medium">{item.name}</p>
                    <p className="mt-0.5 truncate text-[10.5px] text-muted-foreground">
                      {item.subject}
                      {item.topic ? ` · ${item.topic}` : ""} · reviewed{" "}
                      {item.daysSince < 1 ? "today" : `${Math.round(item.daysSince)}d ago`}
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    <span className="text-[11px] font-medium tnum" style={{ color: meta.hex }}>
                      {item.retention}%
                    </span>
                    <StartConceptButton
                      subject={item.subject}
                      concept={item.name}
                      label="Revise"
                      className="inline-flex h-7 items-center rounded-full border border-border px-2.5 text-[10.5px] transition-colors hover:border-primary/40"
                    />
                  </div>
                </div>
                <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-secondary">
                  <div
                    className="h-full rounded-full transition-all duration-700"
                    style={{ width: `${item.retention}%`, background: meta.hex }}
                  />
                </div>
                <p className="mt-2 text-[10.5px] leading-relaxed text-muted-foreground">
                  {item.factors.slice(0, 3).join(" · ")}
                </p>
              </div>
            );
          })}
        </div>
      )}

      <p className="mt-3 text-[10.5px] leading-relaxed text-muted-foreground">
        Estimated retention blends your recorded mastery with time since review, incorrect answers and hint
        use. It predicts risk; it does not prove you have forgotten anything.
      </p>
    </section>
  );
}
