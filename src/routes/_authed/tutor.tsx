import { useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import {
  AlertCircle,
  BookOpen,
  FileText,
  Loader2,
  Mic,
  MicOff,
  Plus,
  Send,
  Sparkles,
  Volume2,
  VolumeX,
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import PageHeader from "@/components/app/PageHeader";
import VisualLessonRenderer from "@/components/visual/VisualLessonRenderer";
import { SUBJECTS } from "@/lib/aha";
import { btnGhost, btnPrimary } from "@/lib/ui";
import { matchVisualTemplate, type VisualLessonSpec } from "@/lib/visualEngine";
import { useVoiceLearning } from "@/lib/voice";
import { ahaApi } from "@/services/ahaApi";
import { ahaDb } from "@/services/ahaDb";
import type { TutorMode, TutorThread, UnderstandingState } from "@/types/database";

export interface TutorSearch {
  subject?: string;
  concept?: string;
}

export const Route = createFileRoute("/_authed/tutor")({
  validateSearch: (search: Record<string, unknown>): TutorSearch => ({
    subject: typeof search.subject === "string" ? search.subject : undefined,
    concept: typeof search.concept === "string" ? search.concept : undefined,
  }),
  component: LiveTutorPage,
});

const TUTOR_MODES: ReadonlyArray<{ key: TutorMode; label: string; hint: string }> = [
  { key: "eli10", label: "Explain Like I'm 10", hint: "Everyday intuition, zero jargon" },
  { key: "step_by_step", label: "Step-by-Step Teacher", hint: "Numbered micro-moves with rationale" },
  { key: "real_world", label: "Real-World Examples", hint: "Concrete physical or daily scenarios" },
  { key: "visual", label: "Visual Thinker", hint: "Spatial layouts, tables & sketches" },
  { key: "socratic", label: "Socratic Questioning", hint: "Guided questions exposing assumptions" },
  { key: "exam_prep", label: "Exam Preparation", hint: "Rubric terms, traps & step marks" },
  { key: "challenge_me", label: "Challenge Me", hint: "Edge cases & transfer stress-tests" },
  { key: "from_zero", label: "Teach Me From Zero", hint: "Assumes zero prior background" },
];

const UNDERSTANDING_META: Record<UnderstandingState, { label: string; desc: string; cls: string }> = {
  unassessed: { label: "Ready to assess", desc: "Share your current thinking to begin live detection.", cls: "border-border text-muted-foreground" },
  understands: { label: "Genuine understanding", desc: "Explained or applied the mechanism accurately.", cls: "border-emerald-500/35 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400" },
  partial: { label: "Partial understanding", desc: "Core piece is right, missing a link or condition.", cls: "border-cyan-500/35 bg-cyan-500/10 text-cyan-700 dark:text-cyan-300" },
  guessing: { label: "Guessing detected", desc: "Hedging or trying answers without causal reasoning.", cls: "border-amber-500/35 bg-amber-500/10 text-amber-700 dark:text-amber-300" },
  memorised: { label: "Memorised phrasing", desc: "Repeated a rule/slogan without justifying why it holds.", cls: "border-amber-500/35 bg-amber-500/10 text-amber-700 dark:text-amber-300" },
  misconception: { label: "Misconception detected", desc: "Specific flawed mental model identified.", cls: "border-rose-500/35 bg-rose-500/10 text-rose-600 dark:text-rose-400" },
  needs_reexplanation: { label: "Needs fresh explanation", desc: "Stuck or requesting a cleaner mental model.", cls: "border-primary/35 bg-primary/10 text-primary" },
};

function LiveTutorPage() {
  const search = Route.useSearch();
  const queryClient = useQueryClient();

  useEffect(() => {
    document.title = "Live AI Tutor · AHA";
  }, []);

  const threadsQ = useQuery({
    queryKey: ["tutor-threads"],
    queryFn: () => ahaDb.listTutorThreads(25),
  });

  const materialsQ = useQuery({
    queryKey: ["materials"],
    queryFn: () => ahaDb.listMaterials(20),
  });

  const threads = useMemo(() => threadsQ.data ?? [], [threadsQ.data]);
  const materials = (materialsQ.data ?? []).filter((m) => m.extraction_status === "ready");

  const [activeThread, setActiveThread] = useState<TutorThread | null>(null);
  const [subject, setSubject] = useState(search.subject || "Physics");
  const [concept, setConcept] = useState(search.concept || "");
  const [mode, setMode] = useState<TutorMode>("socratic");
  const [materialId, setMaterialId] = useState<string>("");
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [voiceOutput, setVoiceOutput] = useState(false);
  const [visualSpec, setVisualSpec] = useState<VisualLessonSpec | null>(() =>
    matchVisualTemplate(search.subject, search.concept),
  );
  const [showVisual, setShowVisual] = useState(true);

  const voice = useVoiceLearning((chunk) => {
    setInput((prev) => (prev ? `${prev} ${chunk}` : chunk));
  });

  useEffect(() => {
    if (!activeThread && threads.length > 0 && !search.concept) {
      const first = threads[0];
      setActiveThread(first);
      setSubject(first.subject);
      setConcept(first.concept);
      setMode(first.mode);
      setMaterialId(first.material_id || "");
      setVisualSpec(matchVisualTemplate(first.subject, first.concept));
    }
  }, [threads, activeThread, search.concept]);

  function startNewThread() {
    setActiveThread(null);
    setConcept("");
    setError("");
  }

  async function send(overrideText?: string, overrideSubject?: string, overrideConcept?: string) {
    const text = (overrideText ?? input).trim();
    if (!text || busy) return;
    const targetSubj = overrideSubject || activeThread?.subject || subject;
    const targetConcept = overrideConcept || activeThread?.concept || concept.trim();
    if (!targetConcept) {
      setError("Enter a concept you want to work through first.");
      return;
    }
    if (overrideSubject) setSubject(overrideSubject);
    if (overrideConcept) setConcept(overrideConcept);
    const matchedVisual = matchVisualTemplate(targetSubj, `${targetConcept} ${text}`);
    if (matchedVisual) {
      setVisualSpec(matchedVisual);
      setShowVisual(true);
    }
    if (voice.listening) voice.stopListening();
    setBusy(true);
    setError("");
    setInput("");
    try {
      const res = await ahaApi.liveTutorTurn({
        threadId: overrideConcept ? undefined : activeThread?.id,
        subject: targetSubj,
        concept: targetConcept,
        mode,
        materialId: materialId || null,
        message: text,
      });
      setActiveThread(res.thread);
      void queryClient.invalidateQueries({ queryKey: ["tutor-threads"] });
      if (voiceOutput && voice.ttsSupported) {
        voice.speak(`${res.turn.reply} ${res.turn.check_question || ""}`);
      }
    } catch (e) {
      setInput((curr) => (curr.trim() ? curr : text));
      setError(e instanceof Error ? e.message : "Could not reach Live AI Tutor.");
    } finally {
      setBusy(false);
    }
  }

  const latestState: UnderstandingState = activeThread?.latest_understanding ?? "unassessed";
  const stateMeta = UNDERSTANDING_META[latestState];
  const latestAhaMsg = [...(activeThread?.messages ?? [])].reverse().find((m) => m.role === "aha");

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="AHA Live AI Tutor & Voice Learning"
        title="Adaptive teaching with live understanding detection"
        description="Switch between 8 pedagogical modes, talk using voice or text, ground questions in your uploaded study materials, and watch AHA detect guessing, memorisation, or misconceptions in real time."
        actions={
          <div className="flex flex-wrap items-center gap-2">
            {voice.ttsSupported && (
              <button
                type="button"
                onClick={() => {
                  if (voiceOutput) voice.stopSpeaking();
                  setVoiceOutput((v) => !v);
                }}
                className={btnGhost}
              >
                {voiceOutput ? <Volume2 className="h-3.5 w-3.5 text-primary" /> : <VolumeX className="h-3.5 w-3.5" />}
                {voiceOutput ? "Spoken replies on" : "Spoken replies off"}
              </button>
            )}
            <button type="button" onClick={startNewThread} className={btnPrimary}>
              <Plus className="h-3.5 w-3.5" /> New tutoring thread
            </button>
          </div>
        }
      />

      <div className="grid gap-4 lg:grid-cols-[260px_1fr]">
        {/* Left column: Saved threads + Live Understanding Telemetry */}
        <div className="space-y-4">
          <section className="rounded-2xl border border-border bg-card p-4">
            <p className="font-mono text-[9.5px] uppercase tracking-[0.14em] text-muted-foreground">
              Live Understanding Detector
            </p>
            <div className={`mt-2.5 rounded-xl border px-3 py-2.5 ${stateMeta.cls}`}>
              <p className="text-[12.5px] font-medium">{stateMeta.label}</p>
              <p className="mt-0.5 text-[11px] opacity-90">{stateMeta.desc}</p>
            </div>
            {latestAhaMsg?.understanding_evidence && (
              <div className="mt-3 space-y-1.5 text-[11px] text-muted-foreground">
                <p>
                  <strong className="text-foreground">Signal:</strong> {latestAhaMsg.understanding_evidence}
                </p>
                {latestAhaMsg.adaptation_note && (
                  <p>
                    <strong className="text-foreground">Adaptation:</strong> {latestAhaMsg.adaptation_note}
                  </p>
                )}
              </div>
            )}
          </section>

          <section className="rounded-2xl border border-border bg-card p-4">
            <p className="font-mono text-[9.5px] uppercase tracking-[0.14em] text-muted-foreground">
              Recent threads ({threads.length})
            </p>
            <div className="mt-2.5 space-y-1.5">
              {threads.length === 0 ? (
                <p className="text-[11.5px] text-muted-foreground">
                  Your tutoring conversations will be saved here with full session memory.
                </p>
              ) : (
                threads.map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => {
                      setActiveThread(t);
                      setSubject(t.subject);
                      setConcept(t.concept);
                      setMode(t.mode);
                      setMaterialId(t.material_id || "");
                      setVisualSpec(matchVisualTemplate(t.subject, t.concept));
                    }}
                    className={`w-full rounded-xl border px-3 py-2 text-left transition-colors ${
                      activeThread?.id === t.id
                        ? "border-primary bg-primary/10"
                        : "border-border hover:border-primary/40"
                    }`}
                  >
                    <p className="truncate text-[12.5px] font-medium">{t.concept}</p>
                    <p className="mt-0.5 truncate text-[10.5px] text-muted-foreground">
                      {t.subject} · {t.latest_understanding.replace(/_/g, " ")}
                    </p>
                  </button>
                ))
              )}
            </div>
          </section>
        </div>

        {/* Main Interactive Tutor Workspace */}
        <section className="flex min-h-[560px] flex-col rounded-2xl border border-border bg-card">
          {/* Topic & Source Grounding Bar */}
          <div className="space-y-3 border-b border-border p-4">
            <div className="grid gap-2.5 sm:grid-cols-3">
              <select
                value={subject}
                disabled={Boolean(activeThread)}
                onChange={(e) => setSubject(e.target.value)}
                aria-label="Subject"
                className="h-9 rounded-xl border border-border bg-background px-3 text-[12.5px] outline-none focus:border-primary disabled:opacity-70"
              >
                {SUBJECTS.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
              <input
                value={concept}
                disabled={Boolean(activeThread)}
                onChange={(e) => setConcept(e.target.value)}
                placeholder="Concept (e.g. Projectile Motion)"
                className="h-9 rounded-xl border border-border bg-background px-3 text-[12.5px] outline-none focus:border-primary disabled:opacity-70"
              />
              <select
                value={materialId}
                onChange={(e) => setMaterialId(e.target.value)}
                aria-label="Optional study material"
                className="h-9 rounded-xl border border-border bg-background px-3 text-[12.5px] outline-none focus:border-primary"
              >
                <option value="">No attached material</option>
                {materials.map((m) => (
                  <option key={m.id} value={m.id}>
                    Source: {m.title || m.file_name}
                  </option>
                ))}
              </select>
            </div>

            {/* 8 Explanation Mode Pills */}
            <div className="flex flex-wrap gap-1.5">
              {TUTOR_MODES.map((m) => (
                <button
                  key={m.key}
                  type="button"
                  onClick={() => setMode(m.key)}
                  title={m.hint}
                  className={`rounded-full border px-2.5 py-1 text-[11px] transition-colors ${
                    mode === m.key
                      ? "border-primary bg-primary/12 font-medium text-primary"
                      : "border-border text-muted-foreground hover:border-primary/40 hover:text-foreground"
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>
          </div>

          {/* Visual-First AI Explanation Stage (Show First · Explain Second · Test Third) */}
          <div className="border-b border-border bg-primary/[0.03] px-4 py-3 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="font-mono text-[9.5px] uppercase tracking-[0.14em] text-primary">
                  Visual Tutor Triggers:
                </span>
                {[
                  { label: "Electric motor", subj: "Physics", conc: "Electric Motor", q: "How does an electric motor work?" },
                  { label: "Photosynthesis", subj: "Biology", conc: "Photosynthesis", q: "Show me how photosynthesis produces glucose and oxygen" },
                  { label: "Human heart", subj: "Biology", conc: "Human Heart", q: "Walk me through how the four heart chambers pump blood" },
                  { label: "Quadratics", subj: "Mathematics", conc: "Quadratic Equations", q: "Show me how a, b, and c transform a quadratic graph" },
                ].map((vp) => (
                  <button
                    key={vp.label}
                    type="button"
                    onClick={() => {
                      setActiveThread(null);
                      void send(vp.q, vp.subj, vp.conc);
                    }}
                    className="rounded-full border border-primary/30 bg-background px-2.5 py-0.5 text-[10.5px] font-medium text-primary transition-colors hover:bg-primary hover:text-white"
                  >
                    {vp.label}
                  </button>
                ))}
              </div>
              {visualSpec && (
                <button
                  type="button"
                  onClick={() => setShowVisual((s) => !s)}
                  className="text-[11px] font-medium text-muted-foreground hover:text-foreground"
                >
                  {showVisual ? "Hide visual stage" : "Show interactive visual"}
                </button>
              )}
            </div>

            {visualSpec && showVisual && (
              <div className="rounded-2xl border border-border bg-card p-3.5">
                <VisualLessonRenderer key={visualSpec.id} spec={visualSpec} compact />
              </div>
            )}
          </div>

          {/* Conversation Stream */}
          <div className="flex-1 space-y-3.5 overflow-y-auto p-4 sm:p-5">
            {(!activeThread || activeThread.messages.length === 0) && (
              <div className="rounded-2xl border border-dashed border-border p-6 text-center">
                <BookOpen className="mx-auto h-5 w-5 text-primary" />
                <p className="mt-2.5 text-[14px] font-medium">
                  Start a live conversation or oral knowledge check
                </p>
                <p className="mx-auto mt-1 max-w-md text-[12px] text-muted-foreground">
                  Tell AHA what you think you understand — or tap the microphone to speak aloud. AHA remembers
                  your past misconceptions and adapts dynamically.
                </p>
                <div className="mt-4 flex flex-wrap justify-center gap-2">
                  {[
                    "I think I understand this — test me with an oral check!",
                    "Explain this from zero using an analogy",
                    "Walk me through the biggest exam trap here",
                  ].map((starter) => (
                    <button
                      key={starter}
                      type="button"
                      onClick={() => void send(starter)}
                      className="rounded-full border border-border bg-background px-3 py-1.5 text-[11.5px] text-muted-foreground hover:border-primary/40 hover:text-foreground"
                    >
                      {starter}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {(activeThread?.messages ?? []).map((m, idx) => (
              <div key={idx} className={`flex flex-col ${m.role === "student" ? "items-end" : "items-start"}`}>
                {m.role === "aha" && m.understanding_state && m.understanding_state !== "unassessed" && (
                  <div className="mb-1 flex flex-wrap items-center gap-1.5">
                    <span
                      className={`inline-flex rounded-full border px-2 py-0.5 font-mono text-[9px] uppercase tracking-[0.1em] ${UNDERSTANDING_META[m.understanding_state].cls}`}
                    >
                      {UNDERSTANDING_META[m.understanding_state].label}
                    </span>
                    {m.mode && (
                      <span className="font-mono text-[9.5px] text-muted-foreground">
                        mode: {m.mode.replace(/_/g, " ")}
                      </span>
                    )}
                  </div>
                )}

                <div
                  className={`max-w-[88%] rounded-2xl px-4 py-3 text-[13px] leading-relaxed ${
                    m.role === "student" ? "bg-primary text-white" : "bg-secondary text-foreground"
                  }`}
                >
                  <p className="whitespace-pre-wrap">{m.content}</p>
                  {m.citations && m.citations.length > 0 && (
                    <div className="mt-2 flex flex-wrap gap-1.5 border-t border-border/60 pt-2">
                      {m.citations.map((c, ci) => (
                        <span
                          key={ci}
                          className="inline-flex items-center gap-1 rounded-md bg-background/80 px-2 py-0.5 text-[10px] text-muted-foreground"
                        >
                          <FileText className="h-2.5 w-2.5 text-primary" /> {c}
                        </span>
                      ))}
                    </div>
                  )}
                </div>

                {m.role === "aha" && m.check_question && (
                  <div className="mt-2 max-w-[85%] rounded-2xl border border-[#22D3EE]/35 bg-[#22D3EE]/[0.08] px-4 py-2.5 text-[12.5px]">
                    <p className="flex items-center gap-1 font-mono text-[9px] uppercase tracking-[0.14em] text-[#0891B2] dark:text-[#22D3EE]">
                      <Sparkles className="h-2.5 w-2.5" /> Check your understanding
                    </p>
                    <p className="mt-1 text-foreground">{m.check_question}</p>
                  </div>
                )}
              </div>
            ))}

            {busy && (
              <div className="flex items-center gap-2 text-[12px] text-muted-foreground">
                <Loader2 className="h-3.5 w-3.5 animate-spin text-primary" /> Evaluating understanding &amp; crafting response…
              </div>
            )}

            {(error || voice.voiceError) && (
              <p
                role="alert"
                className="flex items-start gap-2 rounded-xl border border-destructive/30 bg-destructive/5 px-3 py-2 text-[12px] text-destructive"
              >
                <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" /> {error || voice.voiceError}
              </p>
            )}
          </div>

          {/* Voice + Text Composer */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void send();
            }}
            className="border-t border-border p-3.5"
          >
            {voice.listening && (
              <p className="mb-2 flex items-center gap-2 text-[11.5px] text-rose-500">
                <span className="h-2 w-2 animate-pulse rounded-full bg-rose-500" />
                Voice learning active — speak your explanation or question, then click Send.
              </p>
            )}
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => (voice.listening ? voice.stopListening() : voice.startListening())}
                disabled={!voice.supported}
                title={
                  voice.supported
                    ? voice.listening
                      ? "Stop listening"
                      : "Speak to AHA"
                    : "Browser speech recognition unavailable — type below"
                }
                className={`grid h-10 w-10 shrink-0 place-items-center rounded-full border transition-colors disabled:opacity-40 ${
                  voice.listening
                    ? "border-rose-500 bg-rose-500/15 text-rose-500"
                    : "border-border text-muted-foreground hover:border-primary/40 hover:text-foreground"
                }`}
              >
                {voice.listening ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
              </button>
              <input
                value={voice.listening && voice.interim ? `${input} ${voice.interim}`.trim() : input}
                onChange={(e) => setInput(e.target.value)}
                placeholder={
                  voice.supported
                    ? "Type or speak your reasoning, answer, or question…"
                    : "Type your reasoning, answer, or question…"
                }
                maxLength={1800}
                className="h-10 flex-1 rounded-full border border-border bg-background px-4 text-[13px] outline-none focus:border-primary"
              />
              <button
                type="submit"
                disabled={!input.trim() || busy}
                className={`${btnPrimary} h-10 px-4`}
              >
                <Send className="h-3.5 w-3.5" /> Send
              </button>
            </div>
          </form>
        </section>
      </div>
    </div>
  );
}
