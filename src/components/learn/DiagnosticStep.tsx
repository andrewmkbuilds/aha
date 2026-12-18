import { AlertCircle, ArrowRight, Loader2 } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import QuestionInput from "@/components/learn/QuestionInput";
import { btnPrimary } from "@/lib/ui";
import { ahaApi } from "@/services/ahaApi";
import type { Diagnosis, LearningSession, Lesson, Question } from "@/types/database";

function givenText(question?: Question): string {
  const saved = (question?.student_response || "").trim();
  return saved && saved !== "(no answer given)" ? saved : "";
}

const keyFor = (sessionId: string) => `aha:diagnostic:${sessionId}`;

function storedIndex(key: string): number | null {
  if (typeof window === "undefined") return null;
  try {
    const n = Number(window.sessionStorage.getItem(key));
    return Number.isInteger(n) && n >= 0 ? n : null;
  } catch {
    return null;
  }
}

export default function DiagnosticStep({
  sessionId,
  questions,
  onDone,
}: {
  sessionId: string;
  questions: Question[];
  onDone: (result: { session: LearningSession; diagnosis: Diagnosis; lesson: Lesson }) => void;
}) {
  const [answers, setAnswers] = useState<Record<string, string>>(() => {
    const seed: Record<string, string> = {};
    questions.forEach((item) => {
      const saved = givenText(item);
      if (saved) seed[item.id] = saved;
    });
    return seed;
  });

  const [index, setIndex] = useState<number>(() => {
    const resumed = storedIndex(keyFor(sessionId));
    if (resumed !== null && resumed < questions.length) return resumed;
    const open = questions.findIndex((item) => !givenText(item));
    return open === -1 ? 0 : open;
  });

  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const times = useRef<Record<string, number>>({});
  const entered = useRef(Date.now());
  const persisted = useRef<Record<string, string>>({});

  useEffect(() => {
    entered.current = Date.now();
    try {
      window.sessionStorage.setItem(keyFor(sessionId), String(index));
    } catch {
      /* resuming still works from saved answers */
    }
  }, [index, sessionId]);

  const q = questions[index];
  const value = answers[q.id] || "";
  const isLast = index === questions.length - 1;

  useEffect(() => {
    const current = value.trim();
    const baseline = persisted.current[q.id] ?? givenText(q);
    if (current === baseline) return;
    const timer = window.setTimeout(() => {
      void ahaApi
        .saveDiagnosticDraft({ sessionId, questionId: q.id, response: current })
        .then(() => {
          persisted.current[q.id] = current;
        })
        .catch(() => {});
    }, 900);
    return () => window.clearTimeout(timer);
  }, [value, q, sessionId]);

  async function run() {
    setBusy(true);
    setError("");
    try {
      const payload = questions.map((item) => ({
        questionId: item.id,
        response: (answers[item.id] || "").trim() || "(no answer given)",
        timeSpent: Math.min(3600, Math.max(0, times.current[item.id] || 0)),
      }));
      const result = await ahaApi.submitDiagnostics({ sessionId, answers: payload });
      try {
        window.sessionStorage.removeItem(keyFor(sessionId));
      } catch {
        /* ignore */
      }
      onDone(result);
    } catch (e) {
      setError(e instanceof Error ? e.message : "AHA could not analyse those answers. Please try again.");
      setBusy(false);
    }
  }

  function next() {
    if (busy) return;
    const spent = Math.round((Date.now() - entered.current) / 1000);
    times.current[q.id] = spent;
    const answer = value.trim();

    if (isLast) {
      void run();
      return;
    }

    void ahaApi
      .saveDiagnosticDraft({ sessionId, questionId: q.id, response: answer, timeSpent: spent })
      .then(() => {
        persisted.current[q.id] = answer;
      })
      .catch(() => {});
    setIndex((i) => i + 1);
  }

  return (
    <div className="rounded-2xl border border-border bg-card p-5 sm:p-6">
      <div className="flex items-center justify-between">
        <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-muted-foreground">
          Diagnostic · {index + 1} of {questions.length}
        </p>
        <div className="flex items-center gap-1.5">
          {questions.map((item, i) => (
            <span
              key={item.id}
              className={`h-[3px] rounded-full transition-all ${
                i === index ? "w-6 bg-primary" : i < index ? "w-3 bg-primary/40" : "w-3 bg-border"
              }`}
            />
          ))}
        </div>
      </div>

      <p className="mt-5 text-[16px] font-medium leading-snug sm:text-[17px]">{q.prompt}</p>
      {q.tests && <p className="mt-1.5 text-[11.5px] text-muted-foreground">Probing: {q.tests}</p>}

      <div className="mt-5">
        <QuestionInput
          question={q}
          value={value}
          disabled={busy}
          onChange={(v) => setAnswers((prev) => ({ ...prev, [q.id]: v }))}
          onSubmit={next}
        />
      </div>

      {error && (
        <p className="mt-4 flex items-start gap-2 rounded-lg border border-destructive/30 bg-destructive/5 px-3 py-2 text-[12.5px] text-destructive">
          <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" /> {error}
        </p>
      )}

      <div className="mt-5 flex items-center justify-between gap-3">
        <p className="text-[11.5px] text-muted-foreground">
          {isLast
            ? "Last one — AHA will read your reasoning, not just your answers."
            : "No marks, no timer pressure."}
        </p>
        <button type="button" onClick={next} disabled={!value.trim() || busy} className={btnPrimary}>
          {busy && isLast ? (
            <>
              <Loader2 className="h-3.5 w-3.5 animate-spin" /> Reading your answers
            </>
          ) : (
            <>
              {isLast ? "Diagnose me" : "Next"}
              {busy ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <ArrowRight className="h-3.5 w-3.5" />
              )}
            </>
          )}
        </button>
      </div>
    </div>
  );
}
