import { useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { AlertCircle, ArrowRight, ChevronDown, Loader2, Sparkles } from "lucide-react";
import { useAuth } from "@/lib/AuthContext";
import { DIFFICULTIES, STYLES, SUBJECTS, profileOf } from "@/lib/aha";
import { startSession } from "@/lib/server-fns";
import MaterialUploader from "@/components/learn/MaterialUploader";
import { btnPrimary } from "@/lib/ui";

const PHASES = ["Diagnose", "Identify", "Rebuild", "Challenge", "Verify", "Track"];

export default function SessionSetup({ initialSubject, initialConcept, openUpload }) {
  const { user } = useAuth();
  const profile = profileOf(user);
  const navigate = useNavigate();
  const start = useServerFn(startSession);

  const [subject, setSubject] = useState(initialSubject || "");
  const [concept, setConcept] = useState(initialConcept || "");
  const [question, setQuestion] = useState("");
  const [difficulty, setDifficulty] = useState("medium");
  const [style, setStyle] = useState(profile.explanation_style || "simple");
  const [materialId, setMaterialId] = useState("");
  const [showUpload, setShowUpload] = useState(!!openUpload);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const ready = subject.trim().length > 1 && concept.trim().length > 1;

  async function begin() {
    setBusy(true);
    setError("");
    try {
      const res = await start({
        data: {
          subject: subject.trim(),
          concept: concept.trim(),
          question: question.trim(),
          difficulty,
          explanation_style: style,
          material_id: materialId,
        },
      });
      navigate({ to: "/learn", search: { session: res.session.id } });
    } catch (e) {
      setError(e?.message || "AHA could not start that session. Please try again.");
      setBusy(false);
    }
  }

  return (
    <div className="grid gap-5 lg:grid-cols-[1.5fr_1fr] lg:items-start">
      <div className="rounded-2xl border border-border bg-card p-5 sm:p-6">
        <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-muted-foreground">New learning session</p>
        <h1 className="mt-2 text-[24px] font-medium tracking-[-0.03em] sm:text-[26px]">What don't you understand?</h1>
        <p className="mt-2 max-w-lg text-[13px] leading-relaxed text-muted-foreground">
          Name one concept. AHA will diagnose it, find the wrong turn and rebuild it from there.
        </p>

        <div className="mt-6 space-y-5">
          <div>
            <label htmlFor="subject" className="text-[12px] font-medium">
              Subject
            </label>
            <input
              id="subject"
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
            <label htmlFor="concept" className="text-[12px] font-medium">
              Concept
            </label>
            <input
              id="concept"
              value={concept}
              onChange={(e) => setConcept(e.target.value)}
              placeholder="Solving linear equations with inverse operations"
              maxLength={140}
              className="mt-1.5 h-11 w-full rounded-xl border border-border bg-background px-3.5 text-[13.5px] outline-none focus:border-[#8B5CF6]"
            />
            <p className="mt-1.5 text-[11px] text-muted-foreground">
              Be specific — “factorising quadratics” beats “algebra”.
            </p>
          </div>

          <div>
            <label htmlFor="question" className="text-[12px] font-medium">
              Anything specific? <span className="font-normal text-muted-foreground">(optional)</span>
            </label>
            <textarea
              id="question"
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              rows={2}
              maxLength={500}
              placeholder="I keep getting the sign wrong when I move terms across."
              className="mt-1.5 w-full resize-none rounded-xl border border-border bg-background p-3.5 text-[13.5px] leading-relaxed outline-none focus:border-[#8B5CF6]"
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <p className="text-[12px] font-medium">Difficulty</p>
              <div className="mt-1.5 space-y-1.5">
                {DIFFICULTIES.map((d) => (
                  <button
                    key={d.key}
                    type="button"
                    onClick={() => setDifficulty(d.key)}
                    className={`flex w-full items-center justify-between rounded-lg border px-3 py-2 text-left transition-colors ${
                      difficulty === d.key ? "border-[#8B5CF6] bg-[#8B5CF6]/8" : "border-border hover:border-[#8B5CF6]/40"
                    }`}
                  >
                    <span className="text-[12.5px]">{d.label}</span>
                    <span className="text-[10.5px] text-muted-foreground">{d.hint}</span>
                  </button>
                ))}
              </div>
            </div>

            <div>
              <p className="text-[12px] font-medium">Explanation style</p>
              <div className="mt-1.5 space-y-1.5">
                {STYLES.map((s) => (
                  <button
                    key={s.key}
                    type="button"
                    onClick={() => setStyle(s.key)}
                    className={`flex w-full items-center justify-between rounded-lg border px-3 py-2 text-left transition-colors ${
                      style === s.key ? "border-[#8B5CF6] bg-[#8B5CF6]/8" : "border-border hover:border-[#8B5CF6]/40"
                    }`}
                  >
                    <span className="text-[12.5px]">{s.label}</span>
                    <span className="text-[10.5px] text-muted-foreground">{s.hint}</span>
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="rounded-xl border border-border p-3.5">
            <button
              type="button"
              onClick={() => setShowUpload((v) => !v)}
              className="flex w-full items-center justify-between text-[12px] font-medium"
            >
              Teach from my own notes
              <ChevronDown className={`h-3.5 w-3.5 transition-transform ${showUpload ? "rotate-180" : ""}`} />
            </button>
            {showUpload && (
              <div className="mt-3">
                <MaterialUploader subject={subject} selectedId={materialId} onSelect={setMaterialId} />
              </div>
            )}
          </div>

          {error && (
            <p className="flex items-start gap-2 rounded-lg border border-destructive/30 bg-destructive/5 px-3 py-2 text-[12.5px] text-destructive">
              <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" /> {error}
            </p>
          )}

          <button type="button" onClick={begin} disabled={!ready || busy} className={`${btnPrimary} w-full sm:w-auto`}>
            {busy ? (
              <>
                <Loader2 className="h-3.5 w-3.5 animate-spin" /> Building your diagnostics
              </>
            ) : (
              <>
                Start diagnosis <ArrowRight className="h-3.5 w-3.5" />
              </>
            )}
          </button>
        </div>
      </div>

      <div className="rounded-2xl border border-border bg-card p-5">
        <p className="flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.16em] text-muted-foreground">
          <Sparkles className="h-3 w-3 text-[#8B5CF6]" /> What happens next
        </p>
        <ol className="mt-4 space-y-3">
          {PHASES.map((p, i) => (
            <li key={p} className="flex items-start gap-3">
              <span className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full bg-secondary font-mono text-[9px] text-muted-foreground">
                {i + 1}
              </span>
              <div>
                <p className="text-[12.5px] font-medium">{p}</p>
                <p className="mt-0.5 text-[11.5px] leading-relaxed text-muted-foreground">
                  {
                    [
                      "Four questions that reveal how you think about it.",
                      "The exact step where your reasoning breaks.",
                      "A new explanation built around that gap.",
                      "Fresh problems, difficulty rising with you.",
                      "A transfer question you have never seen.",
                      "Mastery recorded only if the evidence is there.",
                    ][i]
                  }
                </p>
              </div>
            </li>
          ))}
        </ol>
        <p className="mt-5 border-t border-border pt-4 text-[11.5px] leading-relaxed text-muted-foreground">
          A session usually takes 10–15 minutes. You can leave and resume from the dashboard.
        </p>
      </div>
    </div>
  );
}