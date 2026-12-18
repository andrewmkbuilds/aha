import { Link } from "@tanstack/react-router";
import { Network } from "lucide-react";
import EmptyState from "@/components/app/EmptyState";
import { masteryMeta } from "@/lib/aha";
import type { Concept } from "@/types/database";

export default function MapPreview({ concepts, loading }: { concepts: Concept[]; loading: boolean }) {
  const bySubject = concepts.reduce<Record<string, { total: number; score: number; count: number }>>(
    (acc, c) => {
      const key = c.subject || "General";
      acc[key] = acc[key] || { total: 0, score: 0, count: 0 };
      acc[key].total += 1;
      acc[key].score += c.mastery_score || 0;
      acc[key].count += 1;
      return acc;
    },
    {},
  );

  const subjects = Object.entries(bySubject)
    .map(([name, v]) => ({ name, mastery: Math.round(v.score / v.count), total: v.total }))
    .sort((a, b) => b.mastery - a.mastery)
    .slice(0, 4);

  const weakest = concepts
    .filter((c) => ["needs_improvement", "learning"].includes(c.mastery_status))
    .sort((a, b) => (a.mastery_score || 0) - (b.mastery_score || 0))
    .slice(0, 4);

  return (
    <section className="rounded-2xl border border-border bg-card p-5">
      <div className="flex items-center justify-between">
        <h2 className="text-[15px] font-medium tracking-[-0.01em]">Knowledge map</h2>
        <Link
          to="/knowledge-map"
          className="text-[12px] text-muted-foreground transition-colors hover:text-foreground"
        >
          Open map
        </Link>
      </div>

      {loading ? (
        <div className="mt-4 space-y-2">
          {[0, 1, 2].map((i) => (
            <div key={i} className="h-9 skeleton rounded-lg bg-secondary" />
          ))}
        </div>
      ) : subjects.length === 0 ? (
        <div className="mt-4">
          <EmptyState
            icon={Network}
            title="Your map is empty"
            body="Every concept you study becomes a node with its mastery and prerequisites."
          />
        </div>
      ) : (
        <div className="mt-4">
          <div className="space-y-3">
            {subjects.map((s) => (
              <div key={s.name}>
                <div className="flex items-center justify-between text-[12px]">
                  <span className="font-medium">{s.name}</span>
                  <span className="tnum text-muted-foreground">
                    {s.mastery}% · {s.total} concept{s.total === 1 ? "" : "s"}
                  </span>
                </div>
                <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-secondary">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-[#8B5CF6] to-[#22D3EE]"
                    style={{ width: `${Math.max(3, s.mastery)}%` }}
                  />
                </div>
              </div>
            ))}
          </div>

          {weakest.length > 0 && (
            <div className="mt-5 border-t border-border pt-4">
              <p className="font-mono text-[9.5px] uppercase tracking-[0.14em] text-muted-foreground">
                Weak spots
              </p>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {weakest.map((c) => (
                  <Link
                    key={c.id}
                    to="/learn"
                    search={{ subject: c.subject, concept: c.name }}
                    className="inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] transition-colors hover:bg-secondary"
                    style={{ borderColor: `${masteryMeta(c.mastery_status).hex}55` }}
                  >
                    <span
                      className="h-1.5 w-1.5 rounded-full"
                      style={{ background: masteryMeta(c.mastery_status).hex }}
                    />
                    {c.name}
                  </Link>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
