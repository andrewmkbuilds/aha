import { Link } from "@tanstack/react-router";
import { MessageSquare } from "lucide-react";
import { formatDate } from "@/lib/aha";
import type { IntelligencePayload } from "@/types/database";

export default function ExplainHistory({
  attempts = [],
}: {
  attempts?: IntelligencePayload["explanations"];
}) {
  return (
    <section id="explanations" className="rounded-2xl border border-border bg-card p-5 sm:p-6">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 className="flex items-center gap-2 text-[15px] font-medium tracking-[-0.01em]">
            <MessageSquare className="h-4 w-4 text-[#6366F1]" /> Explain it back
          </h2>
          <p className="mt-1 max-w-xl text-[11.5px] leading-relaxed text-muted-foreground">
            Your written explanations, scored on accuracy, reasoning, application and clarity.
          </p>
        </div>
        <Link
          to="/explain"
          search={{}}
          className="shrink-0 rounded-full border border-border px-3 py-1.5 text-[11.5px] font-medium transition-colors hover:border-primary/40"
        >
          New explanation
        </Link>
      </div>

      {attempts.length === 0 ? (
        <div className="mt-4 rounded-xl border border-dashed border-border p-8 text-center">
          <p className="text-[13px] font-medium">You have not explained anything back yet</p>
          <p className="mx-auto mt-1.5 max-w-sm text-[12px] leading-relaxed text-muted-foreground">
            Explaining a concept in your own words is the fastest way to find out whether you really
            understand it.
          </p>
          <Link
            to="/explain"
            search={{}}
            className="mt-4 inline-flex h-9 items-center rounded-full bg-primary px-4 text-[12px] font-medium text-white"
          >
            Try it now
          </Link>
        </div>
      ) : (
        <div className="mt-4 space-y-1.5">
          {attempts.slice(0, 6).map((a) => (
            <Link
              key={a.id}
              to="/explain"
              search={{ subject: a.subject, concept: a.concept }}
              className="flex items-center justify-between gap-3 rounded-xl border border-border px-3.5 py-2.5 transition-colors hover:border-primary/40"
            >
              <span className="min-w-0">
                <span className="block truncate text-[12.5px] font-medium">{a.concept}</span>
                <span className="mt-0.5 block truncate text-[10.5px] text-muted-foreground">
                  Attempt {a.attempt_number} · {formatDate(a.created_at)} · {a.words} words
                </span>
              </span>
              <span className="flex shrink-0 items-center gap-2">
                <span className="h-1.5 w-16 overflow-hidden rounded-full bg-secondary">
                  <span
                    className="block h-full rounded-full bg-gradient-to-r from-[#8B5CF6] to-[#22D3EE]"
                    style={{ width: `${a.overall || 0}%` }}
                  />
                </span>
                <span className="text-[11.5px] font-medium tnum">{Math.round(a.overall || 0)}%</span>
              </span>
            </Link>
          ))}
        </div>
      )}
    </section>
  );
}
