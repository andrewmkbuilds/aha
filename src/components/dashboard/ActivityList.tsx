import { Link } from "@tanstack/react-router";
import { BookOpen } from "lucide-react";
import EmptyState from "@/components/app/EmptyState";
import { SESSION_STATUS, formatDate, masteryMeta } from "@/lib/aha";
import type { LearningSession } from "@/types/database";

export default function ActivityList({
  sessions,
  loading,
}: {
  sessions: LearningSession[];
  loading: boolean;
}) {
  return (
    <section className="rounded-2xl border border-border bg-card p-5">
      <div className="flex items-center justify-between">
        <h2 className="text-[15px] font-medium tracking-[-0.01em]">Learning activity</h2>
        <Link
          to="/analytics"
          className="text-[12px] text-muted-foreground transition-colors hover:text-foreground"
        >
          Full analytics
        </Link>
      </div>

      {loading ? (
        <div className="mt-4 space-y-2">
          {[0, 1, 2].map((i) => (
            <div key={i} className="h-[52px] skeleton rounded-xl bg-secondary" />
          ))}
        </div>
      ) : sessions.length === 0 ? (
        <div className="mt-4">
          <EmptyState
            icon={BookOpen}
            title="No sessions yet"
            body="Your session history, quiz accuracy and improvement will appear here."
          />
        </div>
      ) : (
        <div className="mt-3 divide-y divide-border">
          {sessions.slice(0, 6).map((s) => {
            const total = s.question_count || 0;
            const accuracy = total ? Math.round(((s.correct_count || 0) / total) * 100) : null;
            const meta = masteryMeta(s.mastery_status);
            return (
              <Link
                key={s.id}
                to="/learn"
                search={{ session: s.id }}
                className="flex items-center justify-between gap-3 py-3 transition-colors hover:bg-secondary/40"
              >
                <div className="min-w-0">
                  <p className="truncate text-[13px] font-medium">{s.concept}</p>
                  <p className="mt-0.5 truncate text-[11px] text-muted-foreground">
                    {s.subject} · {formatDate(s.created_at)}
                    {accuracy !== null ? ` · ${accuracy}% accuracy` : ""}
                  </p>
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  {s.status === "completed" && s.mastery_score ? (
                    <span className="text-[12px] font-medium tnum" style={{ color: meta.hex }}>
                      {Math.round(s.mastery_score)}%
                    </span>
                  ) : (
                    <span className="text-[11px] text-muted-foreground">
                      {SESSION_STATUS[s.status] || s.status}
                    </span>
                  )}
                  <span className="h-1.5 w-1.5 rounded-full" style={{ background: meta.hex }} />
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </section>
  );
}
