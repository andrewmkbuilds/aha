import {
  AlertCircle,
  Loader2,
  MessageSquare,
  Mic,
  MicOff,
  Send,
  Sparkles,
  Volume2,
  VolumeX,
} from "lucide-react";
import { useState } from "react";
import { btnGhost } from "@/lib/ui";
import { useVoiceLearning } from "@/lib/voice";
import { ahaApi } from "@/services/ahaApi";
import type { TutorMessage, TutorMode, UnderstandingState } from "@/types/database";

const MODES: ReadonlyArray<{ key: TutorMode; label: string }> = [
  { key: "socratic", label: "Socratic" },
  { key: "eli10", label: "ELI10" },
  { key: "step_by_step", label: "Step-by-step" },
  { key: "real_world", label: "Real-world" },
  { key: "visual", label: "Visual" },
  { key: "exam_prep", label: "Exam prep" },
  { key: "challenge_me", label: "Challenge me" },
  { key: "from_zero", label: "From zero" },
];

const STATE_BADGE: Record<UnderstandingState, { label: string; cls: string }> = {
  unassessed: { label: "Listening", cls: "border-border text-muted-foreground" },
  understands: { label: "Understands", cls: "border-emerald-500/35 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400" },
  partial: { label: "Partial understanding", cls: "border-cyan-500/35 bg-cyan-500/10 text-cyan-700 dark:text-cyan-300" },
  guessing: { label: "Guessing detected", cls: "border-amber-500/35 bg-amber-500/10 text-amber-700 dark:text-amber-300" },
  memorised: { label: "Memorised phrasing", cls: "border-amber-500/35 bg-amber-500/10 text-amber-700 dark:text-amber-300" },
  misconception: { label: "Misconception detected", cls: "border-rose-500/35 bg-rose-500/10 text-rose-600 dark:text-rose-400" },
  needs_reexplanation: { label: "Needs fresh explanation", cls: "border-primary/35 bg-primary/10 text-primary" },
};

export default function TutorChat({
  sessionId,
  initialMessages = [],
}: {
  sessionId: string;
  initialMessages?: TutorMessage[];
}) {
  const [messages, setMessages] = useState<TutorMessage[]>(initialMessages);
  const [mode, setMode] = useState<TutorMode>("socratic");
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [autoSpeak, setAutoSpeak] = useState(false);

  const voice = useVoiceLearning((chunk) => {
    setInput((prev) => (prev ? `${prev} ${chunk}` : chunk));
  });

  async function submitMessage(text?: string) {
    const message = (text ?? input).trim();
    if (!message || busy) return;
    if (voice.listening) voice.stopListening();
    setBusy(true);
    setError("");
    setInput("");
    setMessages((prev) => [...prev, { role: "student", content: message, mode }]);
    try {
      const reply = await ahaApi.askTutor({ sessionId, message, mode });
      setMessages((prev) => [
        ...prev,
        {
          role: "aha",
          content: reply.reply,
          mode,
          understanding_state: reply.understanding_state,
          understanding_evidence: reply.understanding_evidence,
          adaptation_note: reply.adaptation_note,
        },
        ...(reply.check_question
          ? [{ role: "aha" as const, content: reply.check_question, check: true }]
          : []),
      ]);
      if (autoSpeak && voice.ttsSupported) {
        voice.speak(`${reply.reply} ${reply.check_question || ""}`);
      }
    } catch (e) {
      setMessages((prev) => prev.slice(0, -1));
      setInput((curr) => (curr.trim() ? curr : message));
      setError(e instanceof Error ? e.message : "AHA could not answer that just now.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="rounded-2xl border border-border bg-card">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border px-4 py-3">
        <div className="flex items-center gap-2">
          <MessageSquare className="h-3.5 w-3.5 text-primary" />
          <p className="text-[12.5px] font-medium">AHA Live Tutor · Understanding Detection</p>
        </div>
        {voice.ttsSupported && (
          <button
            type="button"
            onClick={() => {
              if (autoSpeak) voice.stopSpeaking();
              setAutoSpeak((v) => !v);
            }}
            className="inline-flex items-center gap-1 rounded-full border border-border px-2.5 py-1 text-[10.5px] text-muted-foreground hover:text-foreground"
          >
            {autoSpeak ? <Volume2 className="h-3 w-3 text-primary" /> : <VolumeX className="h-3 w-3" />}
            {autoSpeak ? "Voice on" : "Voice off"}
          </button>
        )}
      </div>

      {/* 8 Explanation Modes */}
      <div className="flex gap-1 overflow-x-auto border-b border-border px-3 py-2 no-scrollbar">
        {MODES.map((m) => (
          <button
            key={m.key}
            type="button"
            onClick={() => setMode(m.key)}
            className={`shrink-0 rounded-full border px-2.5 py-1 text-[10.5px] transition-colors ${
              mode === m.key
                ? "border-primary bg-primary/10 font-medium text-primary"
                : "border-border text-muted-foreground hover:border-primary/40"
            }`}
          >
            {m.label}
          </button>
        ))}
      </div>

      <div className="max-h-[340px] space-y-3 overflow-y-auto p-4">
        {messages.length === 0 && (
          <div className="flex flex-wrap gap-2">
            {["Why does that step work?", "Explain this like I'm 10", "Give me a harder edge case"].map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => void submitMessage(s)}
                className="rounded-full border border-border px-3 py-1.5 text-[11.5px] text-muted-foreground transition-colors hover:border-primary/40 hover:text-foreground"
              >
                {s}
              </button>
            ))}
          </div>
        )}

        {messages.map((m, i) => (
          <div key={i} className={`flex flex-col ${m.role === "student" ? "items-end" : "items-start"}`}>
            {m.role === "aha" && m.understanding_state && m.understanding_state !== "unassessed" && (
              <span
                className={`mb-1 inline-flex items-center rounded-full border px-2 py-0.5 font-mono text-[9px] uppercase tracking-[0.1em] ${STATE_BADGE[m.understanding_state].cls}`}
                title={m.understanding_evidence || ""}
              >
                {STATE_BADGE[m.understanding_state].label}
              </span>
            )}
            <div
              className={`max-w-[85%] rounded-2xl px-3.5 py-2.5 text-[12.5px] leading-relaxed ${
                m.role === "student"
                  ? "bg-primary text-white"
                  : m.check
                    ? "border border-[#22D3EE]/30 bg-[#22D3EE]/8 text-foreground"
                    : "bg-secondary text-foreground"
              }`}
            >
              {m.check && (
                <span className="mb-1 flex items-center gap-1 font-mono text-[9px] uppercase tracking-[0.12em] text-[#0891B2] dark:text-[#22D3EE]">
                  <Sparkles className="h-2.5 w-2.5" /> your turn
                </span>
              )}
              {m.content}
            </div>
          </div>
        ))}

        {busy && (
          <div className="flex items-center gap-2 text-[11.5px] text-muted-foreground">
            <Loader2 className="h-3 w-3 animate-spin" /> Analyzing your understanding…
          </div>
        )}
        {(error || voice.voiceError) && (
          <p role="alert" className="flex items-center gap-1.5 text-[11.5px] text-destructive">
            <AlertCircle className="h-3.5 w-3.5 shrink-0" /> {error || voice.voiceError}
          </p>
        )}
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          void submitMessage();
        }}
        className="flex items-center gap-2 border-t border-border p-3"
      >
        {voice.supported && (
          <button
            type="button"
            onClick={() => (voice.listening ? voice.stopListening() : voice.startListening())}
            aria-label={voice.listening ? "Stop voice input" : "Speak to AHA"}
            className={`grid h-9 w-9 shrink-0 place-items-center rounded-full border transition-colors ${
              voice.listening
                ? "border-rose-500 bg-rose-500/15 text-rose-500"
                : "border-border text-muted-foreground hover:border-primary/40 hover:text-foreground"
            }`}
          >
            {voice.listening ? <MicOff className="h-3.5 w-3.5" /> : <Mic className="h-3.5 w-3.5" />}
          </button>
        )}
        <input
          value={voice.listening && voice.interim ? `${input} ${voice.interim}`.trim() : input}
          onChange={(e) => setInput(e.target.value)}
          placeholder={voice.listening ? "Listening… speak naturally" : "Explain your thinking or ask a question…"}
          maxLength={800}
          className="h-9 flex-1 rounded-full border border-border bg-background px-3.5 text-[12.5px] outline-none focus:border-primary"
        />
        <button
          type="submit"
          disabled={!input.trim() || busy}
          aria-label="Send"
          className={`${btnGhost} h-9 w-9 rounded-full px-0`}
        >
          <Send className="h-3.5 w-3.5" />
        </button>
      </form>
    </div>
  );
}
