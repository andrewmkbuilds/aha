import { Link } from "@tanstack/react-router";
import { AnimatePresence, motion } from "framer-motion";
import { AlertCircle, ArrowLeft, Loader2, RefreshCw } from "lucide-react";
import { useState } from "react";
import ChallengeStep from "@/components/learn/ChallengeStep";
import DiagnosisStep from "@/components/learn/DiagnosisStep";
import DiagnosticStep from "@/components/learn/DiagnosticStep";
import PhaseStepper, { type LearnStepKey } from "@/components/learn/PhaseStepper";
import RebuildStep from "@/components/learn/RebuildStep";
import SessionSummary from "@/components/learn/SessionSummary";
import VerifyStep from "@/components/learn/VerifyStep";
import VisualLessonRenderer from "@/components/visual/VisualLessonRenderer";
import { difficultyLabel, styleLabel } from "@/lib/aha";
import { btnGhost } from "@/lib/ui";
import { matchVisualTemplate } from "@/lib/visualEngine";
import { ahaApi } from "@/services/ahaApi";
import type {
  Diagnosis,
  GradeFeedback,
  LearningSession,
  Lesson,
  Question,
  VerificationResult,
} from "@/types/database";

function deriveStep(session: LearningSession): LearnStepKey {
  if (session.status === "completed") return "summary";
  if (session.status === "verifying") return "verify";
  if (session.status === "challenging") return "challenge";
  if (session.status === "rebuilding" || session.status === "identifying") return "identify";
  return "diagnose";
}

export default function LearnWorkspace({
  initial,
}: {
  initial: { session: LearningSession; questions: Question[] };
}) {
  const [session, setSession] = useState<LearningSession>(initial.session);
  const [questions, setQuestions] = useState<Question[]>(initial.questions || []);
  const [step, setStep] = useState<LearnStepKey>(deriveStep(initial.session));
  const [diagnosis, setDiagnosis] = useState<Diagnosis | null>(initial.session.diagnosis || null);
  const [lesson, setLesson] = useState<Lesson | null>(initial.session.lesson || null);
  const [verification, setVerification] = useState<VerificationResult | null>(
    initial.session.verification || null,
  );
  const [transfer, setTransfer] = useState<Question | null>(
    (initial.questions || []).find((q) => q.phase === "transfer" && !q.student_response) || null,
  );
  const [grade, setGrade] = useState<GradeFeedback | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const diagnostics = questions.filter((q) => q.phase === "diagnostic");
  const matchedVisual = matchVisualTemplate(session.subject, `${session.concept} ${session.topic || ""}`);
  const [showVisualCompanion, setShowVisualCompanion] = useState(true);

  function handleDiagnostics(result: { session: LearningSession; diagnosis: Diagnosis; lesson: Lesson }) {
    setSession(result.session);
    setQuestions((prev) =>
      prev.map((q) => {
        const mark = result.diagnosis?.per_question?.find((p) => p.index === q.order_index);
        return mark ? { ...q, is_correct: mark.correct } : q;
      }),
    );
    setDiagnosis(result.diagnosis);
    setLesson(result.lesson);
    setStep("identify");
  }

  async function handleReady() {
    setStep("challenge");
    try {
      await ahaApi.startChallenges({ sessionId: session.id });
    } catch {
      /* phase still runs locally if status update fails */
    }
  }

  async function handleChallengesDone() {
    setBusy(true);
    setError("");
    try {
      const res = await ahaApi.startVerification({ sessionId: session.id });
      setTransfer(res.question);
      setStep("verify");
    } catch (e) {
      setError(e instanceof Error ? e.message : "AHA could not prepare the verification question.");
    } finally {
      setBusy(false);
    }
  }

  function handleVerified(result: {
    session: LearningSession;
    verification: VerificationResult;
    grade: GradeFeedback;
  }) {
    setSession(result.session);
    setVerification(result.verification);
    setGrade(result.grade || null);
    setStep("summary");
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 2xl:flex-row 2xl:items-start 2xl:justify-between">
        <div className="min-w-0">
          <Link
            to="/learn"
            search={{}}
            className="inline-flex items-center gap-1.5 text-[11.5px] text-muted-foreground transition-colors hover:text-foreground"
          >
            <ArrowLeft className="h-3 w-3" /> New session
          </Link>
          <h1 className="mt-1.5 text-[22px] font-medium leading-[1.2] tracking-[-0.025em] text-foreground sm:text-[26px]">
            {session.concept}
          </h1>
          <div className="mt-1.5 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[11.5px] text-muted-foreground">
            <span>{session.subject}</span>
            {session.topic && <span>· {session.topic}</span>}
            <span>· {difficultyLabel(session.difficulty)}</span>
            <span>· {styleLabel(session.explanation_style)} explanations</span>
          </div>
        </div>
        <div className="min-w-0 max-w-full self-start rounded-xl border border-border bg-card px-3 py-2">
          <PhaseStepper step={step} />
        </div>
      </div>

      {busy && (
        <div className="flex items-center gap-2 rounded-xl border border-border bg-card px-4 py-3 text-[12.5px] text-muted-foreground">
          <Loader2 className="h-3.5 w-3.5 animate-spin text-primary" /> Building your transfer question
        </div>
      )}

      {error && (
        <div className="flex items-start justify-between gap-3 rounded-xl border border-destructive/30 bg-destructive/5 px-4 py-3">
          <p className="flex items-start gap-2 text-[12.5px] text-destructive">
            <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" /> {error}
          </p>
          <button
            type="button"
            onClick={() => void handleChallengesDone()}
            className={`${btnGhost} h-8 text-[11.5px]`}
          >
            <RefreshCw className="h-3 w-3" /> Retry
          </button>
        </div>
      )}

      <AnimatePresence mode="wait">
        <motion.div
          key={step}
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -4 }}
          transition={{ duration: 0.16 }}
        >
          {step === "diagnose" && diagnostics.length === 0 ? (
            <div className="rounded-2xl border border-border bg-card p-6 text-center">
              <p className="text-[13.5px] font-medium">This session has no diagnostic questions</p>
              <p className="mx-auto mt-1.5 max-w-sm text-[12px] leading-relaxed text-muted-foreground">
                Something interrupted it before the questions were saved. Start again and AHA will rebuild it.
              </p>
              <Link to="/learn" search={{}} className={`${btnGhost} mt-4`}>
                Start a new session
              </Link>
            </div>
          ) : step === "diagnose" ? (
            <DiagnosticStep sessionId={session.id} questions={diagnostics} onDone={handleDiagnostics} />
          ) : null}

          {step === "identify" && (
            <DiagnosisStep
              diagnosis={diagnosis}
              concept={session.concept}
              onContinue={() => setStep("rebuild")}
            />
          )}

          {step === "rebuild" && (
            <div className="space-y-4">
              {matchedVisual && (
                <section className="rounded-2xl border border-primary/25 bg-card p-4 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <p className="font-mono text-[9.5px] uppercase tracking-[0.14em] text-primary">
                        Show First · Interactive Visual Companion
                      </p>
                      <p className="text-[13px] font-medium">{matchedVisual.title}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setShowVisualCompanion((v) => !v)}
                      className="text-[11px] text-muted-foreground hover:text-foreground"
                    >
                      {showVisualCompanion ? "Collapse" : "Expand"}
                    </button>
                  </div>
                  {showVisualCompanion && <VisualLessonRenderer spec={matchedVisual} compact />}
                </section>
              )}
              <RebuildStep
                lesson={lesson}
                sessionId={session.id}
                messages={session.tutor_messages || []}
                onReady={() => void handleReady()}
              />
            </div>
          )}

          {step === "challenge" && (
            <ChallengeStep sessionId={session.id} onDone={() => void handleChallengesDone()} />
          )}

          {step === "verify" && transfer && (
            <VerifyStep sessionId={session.id} question={transfer} onDone={handleVerified} />
          )}

          {step === "verify" && !transfer && (
            <div className="rounded-2xl border border-border bg-card p-6 text-center">
              <p className="text-[13px] text-muted-foreground">Preparing your transfer question…</p>
              <button
                type="button"
                onClick={() => void handleChallengesDone()}
                className={`${btnGhost} mt-4`}
              >
                <RefreshCw className="h-3.5 w-3.5" /> Continue
              </button>
            </div>
          )}

          {step === "summary" && (
            <SessionSummary
              session={session}
              verification={verification}
              concept={session.concept}
              grade={grade}
            />
          )}
        </motion.div>
      </AnimatePresence>
    </div>
  );
}
