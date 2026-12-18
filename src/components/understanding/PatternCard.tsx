import { Link } from "@tanstack/react-router";
import { ChevronDown, MessageSquare, Repeat } from "lucide-react";
import { useState } from "react";
import StartConceptButton from "@/components/learn/StartConceptButton";
import { PATTERN_STATUS, formatDate } from "@/lib/aha";
import type { MisconceptionPattern } from "@/types/database";

export default function PatternCard({ pattern }: { pattern: MisconceptionPattern }) {
  const [open, setOpen] = useState(false);
  const meta = PATTERN_STATUS[pattern.status] || PATTERN_STATUS.active;
  const evidence = pattern.evidence || [];

  return (
    <div className="rounded-xl border border-border bg-card p-4">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-[13px] font-medium leading-snug">{pattern.name}</p>
          <p className="mt-1 text-[10.5px] text-muted-foreground">
            {pattern.concept}
            {pattern.subject ? ` · ${pattern.subject}` : ""}
          </p>
        </div>
        <span
          className="shrink-0 rounded-full border px-2 py-0.5 font-mono text-[9px] uppercase tracking-[0.1em]"
          style={{ borderColor: `${meta.hex}55`, color: meta.hex, background: `${meta.hex}12` }}
        >
          {meta.label}
        </span>
      </div>

      <p className="mt-2.5 text-[12px] leading-relaxed text-muted-foreground">{pattern.description}</p>

      <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-[10.5px] text-muted-foreground">
        <span className="inline-flex items-center gap-1 font-medium text-foreground">
          <Repeat className="h-3 w-3 text-primary" /> {pattern.frequency || 1}× observed
        </span>
        <span>first {formatDate(pattern.first_identified)}</span>
        <span>last {formatDate(pattern.last_observed)}</span>
        <span className="rounded-full border border-border px-1.5 py-0.5 font-mono text-[8.5px] uppercase tracking-[0.1em]">
          {pattern.origin === "ai" ? "AI interpretation" : "from diagnosis"}
        </span>
      </div>

      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="mt-3 flex items-center gap-1 text-[11px] font-medium text-primary"
        aria-expanded={open}
      >
        {open ? "Hide evidence" : "Show evidence"}
        <ChevronDown className={`h-3 w-3 transition-transform ${open ? "rotate-180" : ""}`} />
      </button>

      {open && (
        <div className="mt-3 space-y-3 border-t border-border pt-3">
          {pattern.reasoning_error && (
            <div>
              <p className="font-mono text-[9px] uppercase tracking-[0.12em] text-muted-foreground">
                What breaks
              </p>
              <p className="mt-1 text-[12px] leading-relaxed">{pattern.reasoning_error}</p>
            </div>
          )}
          {pattern.correct_reasoning && (
            <div>
              <p className="font-mono text-[9px] uppercase tracking-[0.12em] text-muted-foreground">
                What should happen
              </p>
              <p className="mt-1 text-[12px] leading-relaxed text-muted-foreground">
                {pattern.correct_reasoning}
              </p>
            </div>
          )}
          {evidence.length > 0 && (
            <div>
              <p className="font-mono text-[9px] uppercase tracking-[0.12em] text-muted-foreground">
                Your answers
              </p>
              <div className="mt-1.5 space-y-1.5">
                {evidence.slice(-4).map((e, i) => (
                  <p
                    key={`${e.observed_at}-${i}`}
                    className="border-l-2 border-primary/40 pl-2.5 font-mono text-[11px] leading-relaxed text-muted-foreground"
                  >
                    “{(e.quote || "").slice(0, 220)}”
                  </p>
                ))}
              </div>
            </div>
          )}
          {(pattern.related_concepts || []).length > 0 && (
            <div>
              <p className="font-mono text-[9px] uppercase tracking-[0.12em] text-muted-foreground">
                Related concepts
              </p>
              <div className="mt-1.5 flex flex-wrap gap-1.5">
                {pattern.related_concepts.map((c) => (
                  <span key={c} className="rounded-full border border-border px-2 py-0.5 text-[10.5px]">
                    {c}
                  </span>
                ))}
              </div>
            </div>
          )}
          {(pattern.prerequisite_gaps || []).length > 0 && (
            <div>
              <p className="font-mono text-[9px] uppercase tracking-[0.12em] text-muted-foreground">
                Possible prerequisite gaps
              </p>
              <div className="mt-1.5 flex flex-wrap gap-1.5">
                {pattern.prerequisite_gaps.map((c) => (
                  <span
                    key={c}
                    className="rounded-full border border-amber-500/30 bg-amber-500/8 px-2 py-0.5 text-[10.5px] text-amber-600 dark:text-amber-400"
                  >
                    {c}
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      <div className="mt-3 flex flex-wrap gap-2">
        <StartConceptButton
          subject={pattern.subject || "General"}
          concept={pattern.concept}
          label="Work on this"
          className="inline-flex h-8 items-center gap-1.5 rounded-full bg-primary px-3 text-[11.5px] font-medium text-white transition-colors hover:bg-[#9F75FF]"
        />
        <Link
          to="/explain"
          search={{ subject: pattern.subject || "General", concept: pattern.concept }}
          className="inline-flex h-8 items-center gap-1.5 rounded-full border border-border px-3 text-[11.5px] font-medium transition-colors hover:border-primary/40"
        >
          <MessageSquare className="h-3 w-3" /> Explain it back
        </Link>
      </div>
    </div>
  );
}
