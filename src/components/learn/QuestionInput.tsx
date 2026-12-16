import { useEffect, useRef } from "react";
import type { Question } from "@/types/database";

export default function QuestionInput({
  question,
  value,
  onChange,
  disabled,
  onSubmit,
}: {
  question: Question;
  value: string;
  onChange: (value: string) => void;
  disabled?: boolean;
  onSubmit?: () => void;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    if (disabled) return;
    if (question.type === "numeric") inputRef.current?.focus();
    else if (question.type === "short_answer") textareaRef.current?.focus();
  }, [question.id, question.type, disabled]);

  if (question.type === "multiple_choice") {
    return (
      <div className="space-y-2">
        {question.options.map((option) => {
          const selected = value === option;
          return (
            <button
              key={option}
              type="button"
              disabled={disabled}
              onClick={() => onChange(option)}
              className={`flex w-full items-center gap-3 rounded-xl border px-4 py-3 text-left text-[13.5px] transition-colors disabled:opacity-60 ${
                selected
                  ? "border-primary bg-primary/10 font-medium"
                  : "border-border bg-background hover:border-primary/40"
              }`}
            >
              <span
                className={`grid h-4 w-4 shrink-0 place-items-center rounded-full border ${
                  selected ? "border-primary" : "border-border"
                }`}
              >
                {selected && <span className="h-2 w-2 rounded-full bg-primary" />}
              </span>
              {option}
            </button>
          );
        })}
      </div>
    );
  }

  if (question.type === "numeric") {
    return (
      <input
        ref={inputRef}
        type="text"
        inputMode="decimal"
        value={value}
        disabled={disabled}
        onChange={(e) => onChange(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter" && value.trim() && onSubmit) onSubmit();
        }}
        placeholder="Type your answer"
        className="h-12 w-full rounded-xl border border-border bg-background px-4 text-[15px] outline-none transition-colors focus:border-primary disabled:opacity-60"
      />
    );
  }

  return (
    <textarea
      ref={textareaRef}
      value={value}
      disabled={disabled}
      onChange={(e) => onChange(e.target.value)}
      rows={3}
      maxLength={1500}
      placeholder="Show your reasoning, not just the answer"
      className="w-full resize-none rounded-xl border border-border bg-background p-4 text-[14px] leading-relaxed outline-none transition-colors focus:border-primary disabled:opacity-60"
    />
  );
}
