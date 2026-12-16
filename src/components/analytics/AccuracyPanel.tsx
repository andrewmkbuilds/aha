import ChartCard from "@/components/analytics/ChartCard";
import type { Difficulty, Question } from "@/types/database";

const LEVELS: ReadonlyArray<{ key: Difficulty; label: string; color: string }> = [
  { key: "easy", label: "Foundation", color: "#10B981" },
  { key: "medium", label: "Standard", color: "#8B5CF6" },
  { key: "hard", label: "Challenge", color: "#F59E0B" },
];

export default function AccuracyPanel({ questions }: { questions: Question[] }) {
  const answered = questions.filter((q) => q.is_correct === true || q.is_correct === false);
  const overall = answered.length
    ? Math.round((answered.filter((q) => q.is_correct).length / answered.length) * 100)
    : null;

  const byLevel = LEVELS.map((l) => {
    const set = answered.filter((q) => q.difficulty === l.key);
    return {
      ...l,
      total: set.length,
      accuracy: set.length ? Math.round((set.filter((q) => q.is_correct).length / set.length) * 100) : null,
    };
  });

  return (
    <ChartCard
      title="Quiz accuracy"
      subtitle="Every graded answer, split by the difficulty AHA served you."
      empty={answered.length === 0 ? "Answer a few questions and accuracy appears here." : null}
    >
      <div className="flex items-baseline gap-2">
        <p className="text-[30px] font-medium leading-none tracking-[-0.03em] tnum">{overall ?? 0}%</p>
        <p className="text-[11.5px] text-muted-foreground">
          across {answered.length} graded answer{answered.length === 1 ? "" : "s"}
        </p>
      </div>

      <div className="mt-5 space-y-3">
        {byLevel.map((l) => (
          <div key={l.key}>
            <div className="flex items-center justify-between text-[11.5px]">
              <span className="text-muted-foreground">{l.label}</span>
              <span className="tnum">
                {l.accuracy === null ? "—" : `${l.accuracy}%`}
                <span className="ml-1.5 text-muted-foreground">({l.total})</span>
              </span>
            </div>
            <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-secondary">
              <div
                className="h-full rounded-full transition-all duration-700"
                style={{ width: `${l.accuracy ?? 0}%`, background: l.color }}
              />
            </div>
          </div>
        ))}
      </div>
    </ChartCard>
  );
}
