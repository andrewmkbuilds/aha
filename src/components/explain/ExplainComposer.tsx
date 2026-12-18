import { AlertCircle, Loader2, Sparkles } from "lucide-react";
import { useState } from "react";
import { btnPrimary } from "@/lib/ui";

const MIN_WORDS = 12;

export default function ExplainComposer({
  concept,
  attemptNumber,
  onSubmit,
  busy,
  error,
}: {
  concept: string;
  attemptNumber: number;
  onSubmit: (text: string) => void;
  busy: boolean;
  error: string;
}) {
  const [text, setText] = useState("");
  const words = text.trim() ? text.trim().split(/\s+/).length : 0;
  const ready = words >= MIN_WORDS;

  return (
    <div className="rounded-2xl border border-border bg-card p-5 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-muted-foreground">
          Attempt {attemptNumber}
        </p>
        <span className="rounded-full border border-border px-2.5 py-1 font-mono text-[9px] uppercase tracking-[0.12em] text-muted-foreground">
          written explanation
        </span>
      </div>

      <p className="mt-3 text-[16px] font-medium leading-snug">
        Explain {concept} in your own words, as if teaching a classmate who is stuck.
      </p>
      <p className="mt-1.5 text-[11.5px] leading-relaxed text-muted-foreground">
        Say why it works, not just what to do. AHA scores only what you write.
      </p>

      <textarea
        value={text}
        onChange={(e) => setText(e.target.value)}
        rows={9}
        maxLength={4000}
        placeholder="Start by naming the idea, then walk through how it works and where it is used…"
        className="mt-4 w-full resize-none rounded-xl border border-border bg-background p-4 text-[13.5px] leading-relaxed outline-none transition-colors focus:border-primary"
      />

      <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
        <p
          className={`text-[11px] ${ready ? "text-muted-foreground" : "text-amber-600 dark:text-amber-400"}`}
        >
          {words} word{words === 1 ? "" : "s"}
          {ready ? "" : ` · at least ${MIN_WORDS} so AHA has something to judge`}
        </p>
        <button
          type="button"
          onClick={() => onSubmit(text.trim())}
          disabled={!ready || busy}
          className={btnPrimary}
        >
          {busy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Sparkles className="h-3.5 w-3.5" />}
          {busy ? "Reading your explanation" : "Evaluate my explanation"}
        </button>
      </div>

      {error && (
        <p className="mt-3 flex items-start gap-2 rounded-lg border border-destructive/30 bg-destructive/5 px-3 py-2 text-[12px] text-destructive">
          <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" /> {error}
        </p>
      )}
    </div>
  );
}
