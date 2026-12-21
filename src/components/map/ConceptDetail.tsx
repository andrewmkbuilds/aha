import { Link } from "@tanstack/react-router";
import { ArrowRight, Clock, Compass, History, MessageSquare, X } from "lucide-react";
import MasteryRing from "@/components/learn/MasteryRing";
import StartConceptButton from "@/components/learn/StartConceptButton";
import type { GraphPatternSummary } from "@/components/map/ConceptGraph";
import { formatDate, masteryMeta, relativeDate } from "@/lib/aha";
import { btnGhost } from "@/lib/ui";
import type { Concept, LearningSession } from "@/types/database";

export default function ConceptDetail({
  concept,
  sessions,
  sessionsLoading = false,
  allConcepts,
  patterns = [],
  onClose,
  onSelectConcept,
}: {
  concept: Concept | null;
  sessions: LearningSession[];
  sessionsLoading?: boolean;
  allConcepts: Concept[];
  patterns?: GraphPatternSummary[];
  onClose: () => void;
  onSelectConcept: (c: Concept) => void;
}) {
  if (!concept) {
    return (
      <div className="rounded-2xl border border-dashed border-border bg-card/50 p-6 text-center">
        <p className="text-[13px] font-medium">Pick a concept</p>
        <p className="mt-1.5 text-[12px] leading-relaxed text-muted-foreground">
          Every node opens its mastery, prerequisites and the sessions behind them.
        </p>
      </div>
    );
  }

  const meta = masteryMeta(concept.mastery_status);
  const related = (concept.prerequisites || [])
    .map((p) => allConcepts.find((c) => c.name.toLowerCase() === p.toLowerCase()))
    .filter((c): c is Concept => Boolean(c));

  return (
    <div className="rounded-2xl border border-border bg-card p-5">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="font-mono text-[9.5px] uppercase tracking-[0.14em] text-muted-foreground">
            {concept.subject}
            {concept.topic ? ` · ${concept.topic}` : ""}
          </p>
          <h3 className="mt-1.5 text-[16px] font-medium leading-snug tracking-[-0.02em]">{concept.name}</h3>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close"
          className="grid h-7 w-7 shrink-0 place-items-center rounded-lg text-muted-foreground hover:bg-secondary"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </div>

      <div className="mt-4 flex items-center gap-4">
        <MasteryRing value={concept.mastery_score || 0} size={78} color={meta.hex} />
        <div className="space-y-1 text-[11.5px] text-muted-foreground">
          <p className="text-[12px] font-medium" style={{ color: meta.hex }}>
            {meta.label}
          </p>
          <p>
            {concept.attempts || 0} attempt{concept.attempts === 1 ? "" : "s"}
          </p>
          <p className="flex items-center gap-1">
            <Clock className="h-3 w-3" /> reviewed {relativeDate(concept.last_reviewed)}
          </p>
        </div>
      </div>

      {concept.summary && (
        <p className="mt-4 text-[12px] leading-relaxed text-muted-foreground">{concept.summary}</p>
      )}

      {related.length > 0 && (
        <div className="mt-4">
          <p className="font-mono text-[9px] uppercase tracking-[0.14em] text-muted-foreground">
            Prerequisites
          </p>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {related.map((r) => (
              <button
                key={r.id}
                type="button"
                onClick={() => onSelectConcept(r)}
                className="rounded-full border border-border px-2.5 py-1 text-[11px] transition-colors hover:border-primary/40"
              >
                {r.name} · {Math.round(r.mastery_score || 0)}%
              </button>
            ))}
          </div>
        </div>
      )}

      <div className="mt-4">
        <p className="flex items-center gap-1.5 font-mono text-[9px] uppercase tracking-[0.14em] text-muted-foreground">
          <History className="h-3 w-3" /> Previous attempts
        </p>
        {sessionsLoading ? (
          <p className="mt-2 text-[11.5px] text-muted-foreground">Loading your attempts…</p>
        ) : sessions.length === 0 ? (
          <p className="mt-2 text-[11.5px] text-muted-foreground">No sessions for this concept yet.</p>
        ) : (
          <div className="mt-2 space-y-1">
            {sessions.slice(0, 4).map((s) => (
              <Link
                key={s.id}
                to="/learn"
                search={{ session: s.id }}
                className="flex items-center justify-between rounded-lg px-2 py-1.5 text-[11.5px] transition-colors hover:bg-secondary"
              >
                <span className="text-muted-foreground">{formatDate(s.created_at)}</span>
                <span className="flex items-center gap-1.5">
                  <span style={{ color: masteryMeta(s.mastery_status).hex }}>
                    {s.status === "completed" ? `${Math.round(s.mastery_score || 0)}%` : s.status}
                  </span>
                  <ArrowRight className="h-3 w-3 text-muted-foreground" />
                </span>
              </Link>
            ))}
          </div>
        )}
      </div>

      {patterns.length > 0 && (
        <div className="mt-4">
          <p className="font-mono text-[9px] uppercase tracking-[0.14em] text-muted-foreground">
            Related misconceptions
          </p>
          <div className="mt-2 space-y-1.5">
            {patterns.slice(0, 3).map((p) => (
              <div key={p.id} className="rounded-lg border border-amber-500/25 bg-amber-500/5 px-2.5 py-2">
                <p className="text-[11.5px] font-medium leading-snug">{p.name}</p>
                <p className="mt-0.5 text-[10px] text-muted-foreground">
                  {p.frequency || 1}× observed · {p.status}
                </p>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="mt-5 flex flex-wrap gap-2">
        <StartConceptButton subject={concept.subject} concept={concept.name} label="Practise this" />
        <Link
          to="/explore"
          search={{ subject: concept.subject, concept: concept.name }}
          className={`${btnGhost} h-10`}
        >
          <Compass className="h-3.5 w-3.5 text-primary" /> Explore visually
        </Link>
        <Link
          to="/explain"
          search={{ subject: concept.subject, concept: concept.name }}
          className={`${btnGhost} h-10`}
        >
          <MessageSquare className="h-3.5 w-3.5" /> Explain it back
        </Link>
        <Link
          to="/learn"
          search={{ subject: concept.subject, concept: concept.name }}
          className={`${btnGhost} h-10`}
        >
          Open in Learn
        </Link>
      </div>
    </div>
  );
}
