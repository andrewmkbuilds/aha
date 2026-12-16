import { ArrowRight, BookOpen, Eye, Lightbulb } from "lucide-react";
import { useState } from "react";
import TutorChat from "@/components/learn/TutorChat";
import { btnGhost, btnPrimary } from "@/lib/ui";
import type { Lesson, TutorMessage } from "@/types/database";

export default function RebuildStep({
  lesson,
  sessionId,
  messages,
  onReady,
}: {
  lesson: Lesson | null;
  sessionId: string;
  messages: TutorMessage[];
  onReady: () => void;
}) {
  const [revealed, setRevealed] = useState(false);
  const [checkAnswer, setCheckAnswer] = useState("");
  const steps = lesson?.steps || [];

  return (
    <div className="space-y-4">
      <div className="rounded-2xl border border-border bg-card p-5 sm:p-6">
        <div className="flex items-center gap-2">
          <BookOpen className="h-3.5 w-3.5 text-primary" />
          <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-muted-foreground">Rebuild</p>
        </div>
        <h2 className="mt-3 text-[19px] font-medium tracking-[-0.02em]">{lesson?.title}</h2>
        {lesson?.why && (
          <p className="mt-2.5 max-w-2xl text-[13.5px] leading-relaxed text-muted-foreground">{lesson.why}</p>
        )}

        <ol className="mt-6 space-y-3">
          {steps.map((s, i) => (
            <li key={i} className="flex gap-3.5 rounded-xl border border-border p-4">
              <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-primary/12 font-mono text-[10px] text-primary">
                {i + 1}
              </span>
              <div>
                <p className="text-[13.5px] font-medium leading-snug">{s.heading}</p>
                <p className="mt-1 text-[13px] leading-relaxed text-muted-foreground">{s.body}</p>
              </div>
            </li>
          ))}
        </ol>

        {lesson?.example?.prompt && (
          <div className="mt-4 rounded-xl border border-border bg-secondary/40 p-4">
            <p className="font-mono text-[9.5px] uppercase tracking-[0.14em] text-muted-foreground">
              Worked example
            </p>
            <p className="mt-2 text-[13.5px] font-medium leading-relaxed">{lesson.example.prompt}</p>
            <p className="mt-2 whitespace-pre-line text-[13px] leading-relaxed text-muted-foreground">
              {lesson.example.walkthrough}
            </p>
          </div>
        )}

        {lesson?.analogy && (
          <div className="mt-3 flex gap-2.5 rounded-xl border border-[#22D3EE]/25 bg-[#22D3EE]/6 p-4">
            <Lightbulb className="mt-0.5 h-4 w-4 shrink-0 text-[#0891B2] dark:text-[#22D3EE]" />
            <p className="text-[13px] leading-relaxed">{lesson.analogy}</p>
          </div>
        )}

        {(lesson?.key_points?.length ?? 0) > 0 && (
          <div className="mt-4 flex flex-wrap gap-1.5">
            {lesson?.key_points.map((k) => (
              <span
                key={k}
                className="rounded-full border border-border px-2.5 py-1 text-[11px] text-muted-foreground"
              >
                {k}
              </span>
            ))}
          </div>
        )}
      </div>

      {lesson?.check?.question && (
        <div className="rounded-2xl border border-border bg-card p-5">
          <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-muted-foreground">Your turn</p>
          <p className="mt-2.5 text-[13.5px] font-medium leading-relaxed">{lesson.check.question}</p>
          <textarea
            value={checkAnswer}
            onChange={(e) => setCheckAnswer(e.target.value)}
            rows={2}
            placeholder="Try it here before revealing"
            className="mt-3 w-full resize-none rounded-xl border border-border bg-background p-3 text-[13px] outline-none focus:border-primary"
          />
          <div className="mt-3 flex items-center gap-2">
            <button
              type="button"
              onClick={() => setRevealed(true)}
              disabled={revealed}
              className={`${btnGhost} h-9 text-[12.5px]`}
            >
              <Eye className="h-3.5 w-3.5" /> {revealed ? "Revealed" : "Reveal the reasoning"}
            </button>
          </div>
          {revealed && lesson.check.answer && (
            <p className="mt-3 rounded-xl border border-emerald-500/25 bg-emerald-500/5 p-3 text-[12.5px] leading-relaxed">
              {lesson.check.answer}
            </p>
          )}
        </div>
      )}

      <TutorChat sessionId={sessionId} initialMessages={messages} />

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-[11.5px] text-muted-foreground">
          When the steps feel obvious, AHA will give you new problems to prove it.
        </p>
        <button type="button" onClick={onReady} className={btnPrimary}>
          I&apos;m ready to be challenged <ArrowRight className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  );
}
