import { useState } from "react";
import { ArrowRight, MessageSquare } from "lucide-react";
import { SUBJECTS } from "@/lib/aha";
import { btnPrimary } from "@/lib/ui";

export default function ExplainSetup({ initialSubject, initialConcept, concepts, onStart }) {
  const [subject, setSubject] = useState(initialSubject || "");
  const [concept, setConcept] = useState(initialConcept || "");

  const ready = concept.trim().length > 1;
  const recent = (concepts || []).slice(0, 6);

  return (
    <div className="rounded-2xl border border-border bg-card p-5 sm:p-6">
      <div className="flex items-center gap-2">
        <MessageSquare className="h-3.5 w-3.5 text-[#8B5CF6]" />
        <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-muted-foreground">Explain it back</p>
      </div>
      <h2 className="mt-3 text-[19px] font-medium tracking-[-0.02em]">What do you want to explain?</h2>
      <p className="mt-2 max-w-lg text-[12.5px] leading-relaxed text-muted-foreground">
        You will write the explanation in your own words, then AHA scores what you actually wrote and names what is
        missing.
      </p>

      <div className="mt-5 space-y-4">
        <div>
          <label htmlFor="explain-subject" className="text-[12px] font-medium">
            Subject
          </label>
          <input
            id="explain-subject"
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
            placeholder="Mathematics"
            maxLength={60}
            className="mt-1.5 h-11 w-full rounded-xl border border-border bg-background px-3.5 text-[13.5px] outline-none focus:border-[#8B5CF6]"
          />
          <div className="mt-2 flex flex-wrap gap-1.5">
            {SUBJECTS.slice(0, 6).map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => setSubject(s)}
                className={`rounded-full border px-2.5 py-1 text-[11px] transition-colors ${
                  subject === s
                    ? "border-[#8B5CF6] bg-[#8B5CF6]/10 text-foreground"
                    : "border-border text-muted-foreground hover:border-[#8B5CF6]/40"
                }`}
              >
                {s}
              </button>
            ))}
          </div>
        </div>

        <div>
          <label htmlFor="explain-concept" className="text-[12px] font-medium">
            Concept
          </label>
          <input
            id="explain-concept"
            value={concept}
            onChange={(e) => setConcept(e.target.value)}
            placeholder="Inverse operations"
            maxLength={140}
            className="mt-1.5 h-11 w-full rounded-xl border border-border bg-background px-3.5 text-[13.5px] outline-none focus:border-[#8B5CF6]"
          />
          {recent.length > 0 && (
            <div className="mt-2 flex flex-wrap gap-1.5">
              {recent.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => {
                    setConcept(c.name);
                    setSubject(c.subject);
                  }}
                  className="rounded-full border border-border px-2.5 py-1 text-[11px] text-muted-foreground transition-colors hover:border-[#8B5CF6]/40 hover:text-foreground"
                >
                  {c.name}
                </button>
              ))}
            </div>
          )}
        </div>

        <button
          type="button"
          onClick={() => onStart({ subject: subject.trim() || "General", concept: concept.trim() })}
          disabled={!ready}
          className={btnPrimary}
        >
          Start explaining <ArrowRight className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  );
}