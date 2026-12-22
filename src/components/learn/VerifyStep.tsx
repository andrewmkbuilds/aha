import { AlertCircle, Loader2, ShieldCheck } from "lucide-react";
import { useState } from "react";
import QuestionInput from "@/components/learn/QuestionInput";
import { btnPrimary } from "@/lib/ui";
import { ahaApi } from "@/services/ahaApi";
import type { GradeFeedback, LearningSession, Question, VerificationResult } from "@/types/database";

export default function VerifyStep({
  sessionId,
  question,
  onDone,
}: {
  sessionId: string;
  question: Question;
  onDone: (result: {
    session: LearningSession;
    verification: VerificationResult;
    grade: GradeFeedback;
  }) => void;
}) {
  const [response, setResponse] = useState("");
  const [busy, setBusy] = useState(false);
  const [stage, setStage] = useState<"checking" | "assessing">("checking");
  const [graded, setGraded] = useState<GradeFeedback | null>(null);
  const [error, setError] = useState("");

  async function submit() {
    setBusy(true);
    setError("");
    try {
      let grade = graded;
      if (!grade) {
        setStage("checking");
        grade = await ahaApi.submitAnswer({
          questionId: question.id,
          response: response.trim() || "(no answer given)",
          timeSpent: 0,
        });
        setGraded(grade);
      }
      setStage("assessing");
      const result = await ahaApi.finishSession({ sessionId });
      onDone({ session: result.session, verification: result.verification, grade });
    } catch (e) {
      setError(e instanceof Error ? e.message : "AHA could not verify that answer.");
      setBusy(false);
    }
  }

  return (
    <div className="space-y-4">
      <div className="rounded-2xl border border-primary/25 bg-card p-5 sm:p-6">
        <div className="flex items-center gap-2">
          <ShieldCheck className="h-3.5 w-3.5 text-primary" />
          <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-muted-foreground">
            Verification
          </p>
        </div>
        <h2 className="mt-2.5 text-[17px] font-medium leading-[1.25] tracking-[-0.02em] text-foreground sm:text-[19px]">
          One question, no help
        </h2>
        <p className="mt-2 max-w-2xl text-[13px] leading-relaxed text-muted-foreground">
          This is the same idea in a context you have not seen. Answer it alone — mastery is only awarded when
          this answer is right.
        </p>

        <p className="mt-6 text-[16px] font-medium leading-snug sm:text-[17px]">{question.prompt}</p>

        <div className="mt-5">
          <QuestionInput
            question={question}
            value={response}
            disabled={busy}
            onChange={setResponse}
            onSubmit={() => void submit()}
          />
        </div>

        {busy && (
          <p className="mt-4 flex items-center gap-2 text-[12px] text-muted-foreground">
            <Loader2 className="h-3.5 w-3.5 animate-spin text-primary" />
            {stage === "assessing"
              ? "Weighing this answer against everything you did today"
              : "Reading your answer"}
          </p>
        )}

        {error && (
          <p className="mt-4 flex items-start gap-2 rounded-lg border border-destructive/30 bg-destructive/5 px-3 py-2 text-[12.5px] text-destructive">
            <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" /> {error}
          </p>
        )}

        <div className="mt-5 flex items-center justify-between gap-3">
          <p className="text-[11.5px] text-muted-foreground">Hints are off for this question.</p>
          <button
            type="button"
            onClick={() => void submit()}
            disabled={!response.trim() || busy}
            className={btnPrimary}
          >
            {busy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : null}
            {busy
              ? stage === "assessing"
                ? "Assessing evidence"
                : "Checking your answer"
              : "Submit and verify"}
          </button>
        </div>
      </div>
    </div>
  );
}
