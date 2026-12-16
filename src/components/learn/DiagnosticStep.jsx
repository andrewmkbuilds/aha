import { useEffect, useRef, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { AlertCircle, ArrowRight, Loader2 } from "lucide-react";
import { saveDiagnosticDraft, submitDiagnostics } from "@/lib/server-fns";
import QuestionInput from "@/components/learn/QuestionInput";
import { btnPrimary } from "@/lib/ui";

// Only real text counts as an answer: submitDiagnostics stores "(no answer given)"
// for a skipped question, which must not resume as if it had been answered.
function givenText(question) {
  const saved = (question?.student_response || "").trim();
  return saved && saved !== "(no answer given)" ? saved : "";
}

const keyFor = (sessionId) => `aha:diagnostic:${sessionId}`;

function storedIndex(key) {
  if (typeof window === "undefined") return null;
  try {
    const n = Number(window.sessionStorage.getItem(key));
    return Number.isInteger(n) && n >= 0 ? n : null;
  } catch {
    return null;
  }
}

export default function DiagnosticStep({ sessionId, questions, onDone }) {
  const submit = useServerFn(submitDiagnostics);
  const saveDraft = useServerFn(saveDiagnosticDraft);
  const [answers, setAnswers] = useState(() => {
    const seed = {};
    questions.forEach((item) => {
      const saved = givenText(item);
      if (saved) seed[item.id] = saved;
    });
    return seed;
  });
  // Resume at the first question still unanswered, so a reload continues the
  // diagnostic where it stopped rather than restarting it at question one.
  const [index, setIndex] = useState(() => {
    const resumed = storedIndex(keyFor(sessionId));
    if (resumed !== null && resumed < questions.length) return resumed;
    const open = questions.findIndex((item) => !givenText(item));
    return open === -1 ? 0 : open;
  });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const times = useRef({});
  const entered = useRef(Date.now());
  const persisted = useRef({});

  useEffect(() => {
    entered.current = Date.now();
    try {
      window.sessionStorage.setItem(keyFor(sessionId), String(index));
    } catch {
      /* resuming still works from the saved answers alone */
    }
  }, [index, sessionId]);

  const q = questions[index];
  const value = answers[q.id] || "";
  const isLast = index === questions.length - 1;

  // Keep the answer on the server while it is typed: a reload or an interrupted
  // session picks it back up instead of losing the learner's work.
  useEffect(() => {
    const current = value.trim();
    const baseline = persisted.current[q.id] ?? givenText(q);
    if (current === baseline) return;
    const timer = setTimeout(() => {
      saveDraft({ data: { sessionId, questionId: q.id, response: current } })
        .then(() => {
          persisted.current[q.id] = current;
        })
        .catch(() => {});
    }, 900);
    return () => clearTimeout(timer);
  }, [value, q, sessionId, saveDraft]);

  async function run() {
    setBusy(true);
    setError("");
    try {
      const payload = questions.map((item) => ({
        questionId: item.id,
        response: (answers[item.id] || "").trim() || "(no answer given)",
        timeSpent: Math.min(3600, Math.max(0, times.current[item.id] || 0)),
      }));
      const result = await submit({ data: { sessionId, answers: payload } });
      try {
        window.sessionStorage.removeItem(keyFor(sessionId));
      } catch {
        /* nothing to clear */
      }
      onDone(result);
    } catch (e) {
      setError(e?.message || "AHA could not analyse those answers. Please try again.");
      setBusy(false);
    }
  }

  function next() {
    if (busy) return;
    const spent = Math.round((Date.now() - entered.current) / 1000);
    times.current[q.id] = spent;
    const answer = value.trim();

    if (isLast) {
      run();
      return;
    }

    // The next question appears at once and the answer is stored behind it, so the
    // pause after Next never looks like a lost answer.
    saveDraft({ data: { sessionId, questionId: q.id, response: answer, timeSpent: spent } })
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
                i === index ? "w-6 bg-[#8B5CF6]" : i < index ? "w-3 bg-[#8B5CF6]/40" : "w-3 bg-border"
              }`}
            />
          ))}
        </div>
      </div>

      <p className="mt-5 text-[16px] font-medium leading-snug sm:text-[17px]">{q.prompt}</p>
      {q.tests && (
        <p className="mt-1.5 text-[11.5px] text-muted-foreground">Probing: {q.tests}</p>
      )}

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

      <div className="mt-5 flex items-center justify-between">
        <p className="text-[11.5px] text-muted-foreground">
          {isLast ? "Last one — AHA will read your reasoning, not just your answers." : "No marks, no timer pressure."}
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