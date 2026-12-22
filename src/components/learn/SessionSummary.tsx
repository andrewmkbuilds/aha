import { Link } from "@tanstack/react-router";
import { ArrowRight, Brain, Check, CircleDot, Compass, Loader2, Network, RefreshCw } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import MasteryRing from "@/components/learn/MasteryRing";
import { masteryMeta } from "@/lib/aha";
import { btnGhost, btnPrimary } from "@/lib/ui";
import { ahaApi } from "@/services/ahaApi";
import type { GradeFeedback, LearningSession, VerificationResult } from "@/types/database";

function Stat({ label, value }: { label: string; value: string | number }) {
  return (
    <div className="rounded-xl border border-border px-3 py-2.5">
      <p className="font-mono text-[9px] uppercase tracking-[0.12em] text-muted-foreground">{label}</p>
      <p className="mt-1 text-[15px] font-medium tnum">{value}</p>
    </div>
  );
}

export default function SessionSummary({
  session,
  verification,
  concept,
  grade,
}: {
  session: LearningSession;
  verification: VerificationResult | null;
  concept?: string;
  grade: GradeFeedback | null;
}) {
  const v = verification || session.verification;
  const meta = masteryMeta(v?.mastery_status || session.mastery_status);
  const [syncState, setSyncState] = useState<"idle" | "working" | "done" | "error">("idle");
  const synced = useRef(false);

  useEffect(() => {
    if (synced.current) return;
    synced.current = true;
    setSyncState("working");
    void ahaApi
      .syncSessionIntelligence({ sessionId: session.id })
      .then(() => setSyncState("done"))
      .catch(() => setSyncState("error"));
  }, [session.id]);

  const started = session.started_at ? new Date(session.started_at).getTime() : null;
  const ended = session.completed_at ? new Date(session.completed_at).getTime() : null;
  const rawStamped = started && ended ? Math.round((ended - started) / 1000) : 0;
  const stamped = rawStamped > 0 && rawStamped <= 4 * 3600 ? rawStamped : 0;
  const seconds = Number(session.duration_seconds) > 0 ? session.duration_seconds : stamped;
  const minutes = seconds > 0 ? Math.max(1, Math.round(seconds / 60)) : null;

  return (
    <div className="space-y-4">
      <div className="rounded-2xl border border-border bg-card p-5 sm:p-6">
        <div className="flex flex-col gap-6 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-muted-foreground">
              Session complete
            </p>
            <h2 className="mt-2.5 text-[17px] font-medium leading-[1.25] tracking-[-0.02em] text-foreground sm:text-[19px]">
              {session.concept}
            </h2>
            <p className="mt-1 text-[12.5px] text-muted-foreground">
              {session.subject}
              {session.topic ? ` · ${session.topic}` : ""}
            </p>
            <span
              className="mt-3 inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-medium"
              style={{ borderColor: `${meta.hex}55`, color: meta.hex, background: `${meta.hex}12` }}
            >
              <span className="h-1.5 w-1.5 rounded-full" style={{ background: meta.hex }} />
              {meta.label}
            </span>
            {v?.summary && (
              <p className="mt-4 max-w-xl text-[13.5px] leading-relaxed text-muted-foreground">{v.summary}</p>
            )}
          </div>

          <div className="flex shrink-0 items-center gap-5">
            <MasteryRing
              value={v?.mastery_score ?? session.mastery_score ?? 0}
              size={112}
              label="mastery"
              color={meta.hex}
            />
          </div>
        </div>

        {grade && !grade.correct && (
          <div className="mt-5 rounded-xl border border-amber-500/30 bg-amber-500/6 p-4">
            <p className="text-[12.5px] font-medium">The transfer question was not answered correctly yet</p>
            <p className="mt-1.5 text-[12.5px] leading-relaxed text-muted-foreground">{grade.feedback}</p>
            {grade.correct_answer && (
              <p className="mt-1.5 text-[12px] text-muted-foreground">
                Expected: <span className="font-medium text-foreground">{grade.correct_answer}</span>
              </p>
            )}
            <p className="mt-2 text-[11.5px] text-muted-foreground">
              That is why this concept is not marked mastered. Run it again when the steps feel solid.
            </p>
          </div>
        )}

        <div className="mt-6 grid grid-cols-2 gap-2 sm:grid-cols-4">
          <Stat label="Questions" value={session.question_count || 0} />
          <Stat label="Correct" value={session.correct_count || 0} />
          <Stat label="Hints used" value={session.hint_count || 0} />
          <Stat label="Time" value={minutes ? `${minutes} min` : "—"} />
        </div>

        <div className="mt-4 flex flex-wrap items-center gap-2 rounded-xl border border-border px-3.5 py-2.5 text-[11.5px] text-muted-foreground">
          {syncState === "working" && (
            <>
              <Loader2 className="h-3.5 w-3.5 animate-spin text-primary" /> Updating your understanding engine
            </>
          )}
          {syncState === "done" && (
            <>
              <Brain className="h-3.5 w-3.5 text-primary" /> Misconception DNA and your genome snapshot are
              updated
            </>
          )}
          {syncState === "error" && (
            <>
              <Brain className="h-3.5 w-3.5" /> Session saved. The DNA update will run on your next session
            </>
          )}
          <Link
            to="/understanding"
            className="ml-auto inline-flex items-center gap-1 font-medium text-primary"
          >
            Open <ArrowRight className="h-3 w-3" />
          </Link>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="rounded-2xl border border-emerald-500/25 bg-card p-5">
          <p className="flex items-center gap-1.5 font-mono text-[9.5px] uppercase tracking-[0.14em] text-emerald-600 dark:text-emerald-400">
            <Check className="h-3.5 w-3.5" /> Evidence of understanding
          </p>
          <ul className="mt-3 space-y-2">
            {(v?.evidence || []).length ? (
              v?.evidence.map((e, i) => (
                <li key={i} className="text-[12.5px] leading-relaxed text-muted-foreground">
                  {e}
                </li>
              ))
            ) : (
              <li className="text-[12.5px] text-muted-foreground">
                Not enough evidence recorded this session.
              </li>
            )}
          </ul>
        </div>

        <div className="rounded-2xl border border-border bg-card p-5">
          <p className="flex items-center gap-1.5 font-mono text-[9.5px] uppercase tracking-[0.14em] text-muted-foreground">
            <CircleDot className="h-3.5 w-3.5" /> Still open
          </p>
          <ul className="mt-3 space-y-2">
            {(v?.remaining_misconceptions || []).length ? (
              v?.remaining_misconceptions.map((m, i) => (
                <li key={i} className="text-[12.5px] leading-relaxed text-muted-foreground">
                  {m}
                </li>
              ))
            ) : (
              <li className="text-[12.5px] text-muted-foreground">
                No misconceptions remain open for this concept.
              </li>
            )}
          </ul>
        </div>
      </div>

      <div className="rounded-2xl border border-border bg-card p-5">
        <p className="flex items-center gap-1.5 font-mono text-[9.5px] uppercase tracking-[0.14em] text-muted-foreground">
          <Compass className="h-3.5 w-3.5" /> Recommended next steps
        </p>
        <ol className="mt-3 space-y-2">
          {(v?.next_steps || []).length ? (
            v?.next_steps.map((s, i) => (
              <li key={i} className="flex gap-2.5 text-[13px] leading-relaxed">
                <span className="font-mono text-[10px] text-primary">{i + 1}</span>
                {s}
              </li>
            ))
          ) : (
            <li className="text-[12.5px] text-muted-foreground">
              Pick another concept and keep the loop going.
            </li>
          )}
        </ol>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <Link to="/dashboard" className={btnPrimary}>
          Back to dashboard
        </Link>
        <Link to="/knowledge-map" className={btnGhost}>
          <Network className="h-3.5 w-3.5" /> See it on the map
        </Link>
        <Link to="/learn" search={{}} className={btnGhost}>
          <RefreshCw className="h-3.5 w-3.5" /> New concept
        </Link>
        {concept && (
          <Link
            to="/learn"
            search={{ subject: session.subject, concept: session.concept }}
            className="inline-flex h-10 items-center gap-1.5 rounded-full px-3 text-[12.5px] text-muted-foreground transition-colors hover:text-foreground"
          >
            Run this concept again <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        )}
      </div>
    </div>
  );
}
