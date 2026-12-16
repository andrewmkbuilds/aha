import { Link } from "@tanstack/react-router";
import { ArrowRight, Clock, Play } from "lucide-react";
import EmptyState from "@/components/app/EmptyState";
import { SESSION_STATUS, formatDate, masteryMeta, relativeDate } from "@/lib/aha";
import type { Concept, LearningSession } from "@/types/database";

export default function ContinueLearning({
  sessions,
  concepts,
  loading,
}: {
  sessions: LearningSession[];
  concepts: Concept[];
  loading: boolean;
}) {
  const open = sessions.filter((s) => s.status !== "completed");
  const recent = concepts.slice(0, 3);

  return (
    <section className="rounded-2xl border border-border bg-card p-5">
      <div className="flex items-center justify-between">
        <h2 className="text-[15px] font-medium tracking-[-0.01em]">Continue learning</h2>
        <Link
          to="/learn"
          search={{}}
          className="text-[12px] text-muted-foreground transition-colors hover:text-foreground"
        >
          New session
        </Link>
      </div>

      {loading ? (
        <div className="mt-4 space-y-2">
          {[0, 1].map((i) => (
            <div key={i} className="h-[62px] skeleton rounded-xl bg-secondary" />
          ))}
        </div>
      ) : open.length === 0 && recent.length === 0 ? (
        <div className="mt-4">
          <EmptyState
            icon={Play}
            title="Nothing in progress"
            body="Start a session and AHA will hold your place until you finish it."
            action={
              <Link
                to="/learn"
                search={{}}
                className="inline-flex h-9 items-center gap-1.5 rounded-full bg-primary px-4 text-[12.5px] font-medium text-white"
              >
                Start learning <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            }
          />
        </div>
      ) : (
        <div className="mt-4 space-y-2">
          {open.slice(0, 3).map((s) => (
            <Link
              key={s.id}
              to="/learn"
              search={{ session: s.id }}
              className="group flex items-center justify-between gap-3 rounded-xl border border-border px-3.5 py-3 transition-colors hover:border-primary/40 hover:bg-secondary/60"
            >
              <div className="min-w-0">
                <p className="truncate text-[13.5px] font-medium">{s.concept}</p>
                <p className="mt-0.5 truncate text-[11.5px] text-muted-foreground">
                  {s.subject} · {SESSION_STATUS[s.status] || s.status} · {formatDate(s.created_at)}
                </p>
              </div>
              <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-primary/30 bg-primary/10 px-3 py-1.5 text-[11.5px] font-medium text-primary">
                Resume <ArrowRight className="h-3 w-3 transition-transform group-hover:translate-x-0.5" />
              </span>
            </Link>
          ))}

          {recent.length > 0 && (
            <div className="pt-2">
              <p className="font-mono text-[9.5px] uppercase tracking-[0.14em] text-muted-foreground">
                Recently studied
              </p>
              <div className="mt-2 space-y-1">
                {recent.map((c) => (
                  <Link
                    key={c.id}
                    to="/learn"
                    search={{ subject: c.subject, concept: c.name }}
                    className="flex items-center justify-between rounded-lg px-2 py-2 text-[12.5px] transition-colors hover:bg-secondary"
                  >
                    <span className="flex min-w-0 items-center gap-2">
                      <span
                        className="h-1.5 w-1.5 shrink-0 rounded-full"
                        style={{ background: masteryMeta(c.mastery_status).hex }}
                      />
                      <span className="truncate">{c.name}</span>
                    </span>
                    <span className="flex shrink-0 items-center gap-1 text-[11px] text-muted-foreground">
                      <Clock className="h-3 w-3" /> {relativeDate(c.last_reviewed)}
                    </span>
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
