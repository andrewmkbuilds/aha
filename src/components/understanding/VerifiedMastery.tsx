import { Link } from "@tanstack/react-router";
import { BadgeCheck } from "lucide-react";
import { formatDate } from "@/lib/aha";
import type { IntelligencePayload } from "@/types/database";

export default function VerifiedMastery({ verified = [] }: { verified?: IntelligencePayload["verified"] }) {
  return (
    <section id="verified" className="rounded-2xl border border-border bg-card p-5 sm:p-6">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 className="flex items-center gap-2 text-[15px] font-medium tracking-[-0.01em]">
            <BadgeCheck className="h-4 w-4 text-emerald-500" /> Verified mastery
          </h2>
          <p className="mt-1 max-w-xl text-[11.5px] leading-relaxed text-muted-foreground">
            Concepts where you answered a transfer question, in a new context, without help.
          </p>
        </div>
        <span className="shrink-0 rounded-full border border-border px-2.5 py-1 font-mono text-[9px] uppercase tracking-[0.12em] text-muted-foreground">
          {verified.length} verified
        </span>
      </div>

      {verified.length === 0 ? (
        <div className="mt-4 rounded-xl border border-dashed border-border p-8 text-center">
          <p className="text-[13px] font-medium">No verified concepts yet</p>
          <p className="mx-auto mt-1.5 max-w-sm text-[12px] leading-relaxed text-muted-foreground">
            Finishing a session is not enough. A concept is verified only when the transfer question is
            answered correctly, on your own.
          </p>
        </div>
      ) : (
        <div className="mt-4 grid gap-1.5 sm:grid-cols-2">
          {verified.map((c) => (
            <Link
              key={c.id}
              to="/learn"
              search={{ subject: c.subject, concept: c.name }}
              className="flex items-center justify-between gap-3 rounded-xl border border-emerald-500/25 bg-emerald-500/5 px-3.5 py-2.5 transition-colors hover:border-emerald-500/50"
            >
              <span className="min-w-0">
                <span className="block truncate text-[12.5px] font-medium">{c.name}</span>
                <span className="mt-0.5 block truncate text-[10.5px] text-muted-foreground">
                  {c.subject} · {c.attempts} attempt{c.attempts === 1 ? "" : "s"} ·{" "}
                  {formatDate(c.last_reviewed)}
                </span>
              </span>
              <span className="shrink-0 text-[12px] font-medium text-emerald-600 tnum dark:text-emerald-400">
                {Math.round(c.mastery_score)}%
              </span>
            </Link>
          ))}
        </div>
      )}
    </section>
  );
}
