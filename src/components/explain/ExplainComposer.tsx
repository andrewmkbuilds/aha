import { AlertCircle, FileText, GitBranch, ListOrdered, Loader2, Mic, MicOff, Sparkles } from "lucide-react";
import { useState } from "react";
import { btnPrimary } from "@/lib/ui";
import { useVoiceLearning } from "@/lib/voice";
import type { ExplainMode } from "@/types/database";

const MIN_WORDS = 12;

const EXPLAIN_MODES: ReadonlyArray<{
  key: ExplainMode;
  label: string;
  hint: string;
  placeholder: string;
  icon: typeof FileText;
}> = [
  {
    key: "written",
    label: "Written",
    hint: "Free-form explanation in your own words",
    placeholder: "Start by naming the idea, explain WHY it works, and walk through one concrete example…",
    icon: FileText,
  },
  {
    key: "voice",
    label: "Voice-recorded",
    hint: "Speak aloud using browser speech recognition (editable before grading)",
    placeholder: "Tap Start Recording to speak your explanation — or type/edit directly here…",
    icon: Mic,
  },
  {
    key: "step_by_step",
    label: "Step-by-step",
    hint: "Structured numbered causal chain",
    placeholder: "Step 1 (Cause / setup): …\nStep 2 (Mechanism): …\nStep 3 (Result / example): …",
    icon: ListOrdered,
  },
  {
    key: "diagram",
    label: "Diagram-based",
    hint: "Describe components, arrows, and before/after states",
    placeholder: "Components: [A] -> [B] -> [C]\nDescribe what each part does and what happens if one link breaks…",
    icon: GitBranch,
  },
];

export default function ExplainComposer({
  concept,
  attemptNumber,
  onSubmit,
  busy,
  error,
}: {
  concept: string;
  attemptNumber: number;
  onSubmit: (text: string, mode: ExplainMode) => void;
  busy: boolean;
  error: string;
}) {
  const [mode, setMode] = useState<ExplainMode>("written");
  const [text, setText] = useState("");

  const voice = useVoiceLearning((chunk) => {
    setText((prev) => (prev ? `${prev} ${chunk}` : chunk));
  });

  const activeMode = EXPLAIN_MODES.find((m) => m.key === mode) ?? EXPLAIN_MODES[0];
  const combinedText = voice.listening && voice.interim ? `${text} ${voice.interim}`.trim() : text;
  const words = combinedText.trim() ? combinedText.trim().split(/\s+/).length : 0;
  const ready = words >= MIN_WORDS;

  return (
    <div className="rounded-2xl border border-border bg-card p-5 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-muted-foreground">
          Attempt {attemptNumber} · Explain It Back 2.0
        </p>
        <span className="rounded-full border border-border px-2.5 py-1 font-mono text-[9px] uppercase tracking-[0.12em] text-muted-foreground">
          understanding beats length
        </span>
      </div>

      {/* 4 Response Formats */}
      <div className="mt-3 flex flex-wrap gap-1.5">
        {EXPLAIN_MODES.map((m) => (
          <button
            key={m.key}
            type="button"
            onClick={() => {
              if (voice.listening && m.key !== "voice") voice.stopListening();
              setMode(m.key);
            }}
            className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-[11.5px] transition-colors ${
              mode === m.key
                ? "border-primary bg-primary/10 font-medium text-primary"
                : "border-border text-muted-foreground hover:border-primary/40 hover:text-foreground"
            }`}
          >
            <m.icon className="h-3 w-3" /> {m.label}
          </button>
        ))}
      </div>

      <p className="mt-4 text-[16px] font-medium leading-snug">
        Explain {concept} in your own words, as if teaching a classmate who is stuck.
      </p>
      <p className="mt-1 text-[11.5px] leading-relaxed text-muted-foreground">{activeMode.hint}</p>

      {mode === "voice" && (
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border bg-secondary/40 px-3.5 py-2.5">
          <div className="text-[11.5px] text-muted-foreground">
            {voice.supported
              ? voice.listening
                ? "Recording live… speak clearly and your transcript will appear below."
                : "Tap Start Recording to speak your explanation aloud. You can edit the transcript before submitting."
              : "Browser speech recognition is unavailable here — you can still type your explanation below."}
          </div>
          {voice.supported && (
            <button
              type="button"
              onClick={() => (voice.listening ? voice.stopListening() : voice.startListening())}
              className={`inline-flex h-8 items-center gap-1.5 rounded-full px-3 text-[11.5px] font-medium transition-colors ${
                voice.listening
                  ? "bg-rose-500 text-white"
                  : "border border-primary/40 bg-primary/10 text-primary hover:bg-primary hover:text-white"
              }`}
            >
              {voice.listening ? <MicOff className="h-3.5 w-3.5" /> : <Mic className="h-3.5 w-3.5" />}
              {voice.listening ? "Stop recording" : "Start recording"}
            </button>
          )}
        </div>
      )}

      <textarea
        value={combinedText}
        onChange={(e) => setText(e.target.value)}
        rows={9}
        maxLength={5000}
        placeholder={activeMode.placeholder}
        className="mt-3.5 w-full resize-none rounded-xl border border-border bg-background p-4 text-[13.5px] leading-relaxed outline-none transition-colors focus:border-primary"
      />

      <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
        <p
          className={`text-[11px] ${ready ? "text-muted-foreground" : "text-amber-600 dark:text-amber-400"}`}
        >
          {words} word{words === 1 ? "" : "s"}
          {ready ? " · AHA scores accuracy and reasoning, never raw length" : ` · at least ${MIN_WORDS} words to judge`}
        </p>
        <button
          type="button"
          onClick={() => {
            if (voice.listening) voice.stopListening();
            onSubmit(combinedText.trim(), mode);
          }}
          disabled={!ready || busy}
          className={btnPrimary}
        >
          {busy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Sparkles className="h-3.5 w-3.5" />}
          {busy ? "Evaluating understanding…" : "Evaluate my explanation"}
        </button>
      </div>

      {(error || voice.voiceError) && (
        <p
          role="alert"
          className="mt-3 flex items-start gap-2 rounded-lg border border-destructive/30 bg-destructive/5 px-3 py-2 text-[12px] text-destructive"
        >
          <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" /> {error || voice.voiceError}
        </p>
      )}
    </div>
  );
}
