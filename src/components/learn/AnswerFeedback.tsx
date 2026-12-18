import { Check, X } from "lucide-react";
import type { GradeFeedback } from "@/types/database";

export default function AnswerFeedback({
  result,
  onContinue,
  continueLabel = "Continue",
}: {
  result: GradeFeedback;
  onContinue?: () => void;
  continueLabel?: string;
}) {
  const correct = result.correct;
  return (
    <div
      className={`rounded-xl border p-4 ${
        correct ? "border-emerald-500/30 bg-emerald-500/6" : "border-amber-500/30 bg-amber-500/6"
      }`}
    >
      <p className="flex items-center gap-2 text-[12.5px] font-medium">
        <span
          className={`grid h-5 w-5 place-items-center rounded-full ${
            correct ? "bg-emerald-500/15 text-emerald-500" : "bg-amber-500/15 text-amber-500"
          }`}
        >
          {correct ? <Check className="h-3 w-3" /> : <X className="h-3 w-3" />}
        </span>
        {correct ? "That reasoning holds" : "Not quite — here is where it breaks"}
      </p>
      <p className="mt-2.5 text-[13px] leading-relaxed text-foreground">{result.feedback}</p>
      {!correct && result.correct_answer && (
        <p className="mt-2 text-[12.5px] text-muted-foreground">
          Correct answer: <span className="font-medium text-foreground">{result.correct_answer}</span>
        </p>
      )}
      {result.explanation && (
        <p className="mt-2 border-t border-border/60 pt-2 text-[12.5px] leading-relaxed text-muted-foreground">
          {result.explanation}
        </p>
      )}
      {onContinue && (
        <button
          type="button"
          onClick={onContinue}
          className="mt-3 inline-flex h-9 items-center rounded-full bg-foreground px-4 text-[12.5px] font-medium text-background transition-opacity hover:opacity-90"
        >
          {continueLabel}
        </button>
      )}
    </div>
  );
}
