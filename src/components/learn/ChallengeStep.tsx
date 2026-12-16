import { AlertCircle, ArrowRight, Lightbulb, Loader2, RefreshCw } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import AnswerFeedback from "@/components/learn/AnswerFeedback";
import QuestionInput from "@/components/learn/QuestionInput";
import { btnGhost, btnPrimary } from "@/lib/ui";
import { ahaApi } from "@/services/ahaApi";
import type { GradeFeedback, Question } from "@/types/database";

const TOTAL = 3;

export default function ChallengeStep({ sessionId, onDone }: { sessionId: string; onDone: () => void }) {
  const [question, setQuestion] = useState<Question | null>(null);
  const [index, setIndex] = useState(1);
  const [response, setResponse] = useState("");
  const [feedback, setFeedback] = useState<GradeFeedback | null>(null);
  const [hint, setHint] = useState("");
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const entered = useRef(Date.now());

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    setFeedback(null);
    setHint("");
    setResponse("");
    try {
      const res = await ahaApi.nextChallenge({ sessionId });
      setQuestion(res.question);
      setIndex(res.index || 1);
      entered.current = Date.now();
    } catch (e) {
      setError(e instanceof Error ? e.message : "AHA could not build the next question.");
    } finally {
      setLoading(false);
    }
  }, [sessionId]);

  useEffect(() => {
    void load();
  }, [load]);

  async function submitResponse() {
    if (!question) return;
    setBusy(true);
    setError("");
    try {
      const result = await ahaApi.submitAnswer({
        questionId: question.id,
        response: response.trim() || "(no answer given)",
        timeSpent: Math.min(7200, Math.max(0, Math.round((Date.now() - entered.current) / 1000))),
      });
      setFeedback(result);
    } catch (e) {
      setError(e instanceof Error ? e.message : "AHA could not check that answer.");
    } finally {
      setBusy(false);
    }
  }

  async function getHint() {
    if (!question || hint) return;
    setBusy(true);
    setError("");
    try {
      const res = await ahaApi.requestHint({ questionId: question.id });
      setHint(res.hint);
    } catch (e) {
      setError(e instanceof Error ? e.message : "That hint could not be generated.");
    } finally {
      setBusy(false);
    }
  }

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center rounded-2xl border border-border bg-card px-6 py-16 text-center">
        <Loader2 className="h-5 w-5 animate-spin text-primary" />
        <p className="mt-4 text-[13.5px] font-medium">Building a question at your level</p>
        <p className="mt-1 text-[12px] text-muted-foreground">
          Different from the diagnostics, based on what you just learned.
        </p>
      </div>
    );
  }

  if (error && !question) {
    return (
      <div className="rounded-2xl border border-destructive/30 bg-destructive/5 p-6 text-center">
        <AlertCircle className="mx-auto h-5 w-5 text-destructive" />
        <p className="mt-3 text-[13px] text-destructive">{error}</p>
        <button type="button" onClick={() => void load()} className={`${btnGhost} mt-4`}>
          <RefreshCw className="h-3.5 w-3.5" /> Try again
        </button>
      </div>
    );
  }

  if (!question) return null;

  return (
    <div className="space-y-4">
      <div className="rounded-2xl border border-border bg-card p-5 sm:p-6">
        <div className="flex items-center justify-between">
          <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-muted-foreground">
            Challenge · {index} of {TOTAL}
          </p>
          <span className="rounded-full border border-[#6366F1]/30 bg-[#6366F1]/8 px-2.5 py-1 font-mono text-[9px] uppercase tracking-[0.12em] text-[#6366F1]">
            {question.difficulty}
          </span>
        </div>

        <p className="mt-5 text-[16px] font-medium leading-snug sm:text-[17px]">{question.prompt}</p>

        <div className="mt-5">
          <QuestionInput
            question={question}
            value={response}
            disabled={busy || Boolean(feedback)}
            onChange={setResponse}
            onSubmit={() => void submitResponse()}
          />
        </div>

        {hint && (
          <div className="mt-4 flex items-start gap-2.5 rounded-xl border border-[#22D3EE]/30 bg-[#22D3EE]/8 p-3.5">
            <Lightbulb className="mt-0.5 h-4 w-4 shrink-0 text-[#0891B2] dark:text-[#22D3EE]" />
            <p className="text-[12.5px] leading-relaxed">{hint}</p>
          </div>
        )}

        {feedback && (
          <div className="mt-4">
            <AnswerFeedback result={feedback} />
          </div>
        )}

        {error && (
          <p className="mt-4 rounded-lg border border-destructive/30 bg-destructive/5 px-3 py-2 text-[12.5px] text-destructive">
            {error}
          </p>
        )}

        <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
          {!feedback ? (
            <>
              <button
                type="button"
                onClick={() => void getHint()}
                disabled={busy || Boolean(hint)}
                className={`${btnGhost} h-9 text-[12.5px]`}
              >
                <Lightbulb className="h-3.5 w-3.5" /> {hint ? "Hint shown" : "Ask for a hint"}
              </button>
              <button
                type="button"
                onClick={() => void submitResponse()}
                disabled={!response.trim() || busy}
                className={btnPrimary}
              >
                {busy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : null}
                Check my answer
              </button>
            </>
          ) : (
            <>
              <p className="text-[11.5px] text-muted-foreground">
                {feedback.correct
                  ? "Good — the difficulty will hold or rise."
                  : "AHA will ease the next one slightly."}
              </p>
              <button
                type="button"
                onClick={() => (index >= TOTAL ? onDone() : void load())}
                className={btnPrimary}
              >
                {index >= TOTAL ? "Continue to verification" : "Next question"}{" "}
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
