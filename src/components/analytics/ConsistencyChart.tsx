import ChartCard from "@/components/analytics/ChartCard";
import { localDayKey } from "@/lib/aha";
import type { LearningSession } from "@/types/database";

export default function ConsistencyChart({ sessions }: { sessions: LearningSession[] }) {
  const weeks: Array<{ key: string; label: string; start: Date; end: Date; count: number }> = [];
  for (let i = 7; i >= 0; i--) {
    const end = new Date();
    end.setHours(23, 59, 59, 999);
    end.setDate(end.getDate() - i * 7);
    const start = new Date(end);
    start.setDate(start.getDate() - 6);
    start.setHours(0, 0, 0, 0);
    weeks.push({
      key: localDayKey(start),
      label: start.toLocaleDateString("en-US", { month: "short", day: "numeric" }),
      start,
      end,
      count: 0,
    });
  }

  sessions.forEach((s) => {
    const when = new Date(s.created_at);
    const week = weeks.find((w) => when >= w.start && when <= w.end);
    if (week) week.count += 1;
  });

  const max = Math.max(1, ...weeks.map((w) => w.count));
  const activeDays = new Set(
    sessions
      .map((s) => (s.created_at ? new Date(s.created_at) : null))
      .filter((d): d is Date => Boolean(d && !Number.isNaN(d.getTime())))
      .map((d) => localDayKey(d)),
  ).size;

  return (
    <ChartCard
      title="Learning consistency"
      subtitle="Sessions per week over the last eight weeks."
      empty={sessions.length === 0 ? "No sessions recorded yet." : null}
    >
      <div className="flex h-[150px] items-end gap-2">
        {weeks.map((w) => (
          <div key={w.key} className="flex flex-1 flex-col items-center gap-2">
            <div className="flex h-full w-full items-end">
              <div
                className="w-full rounded-md bg-gradient-to-t from-[#6366F1]/55 to-[#8B5CF6] transition-all duration-500"
                style={{ height: `${Math.max(4, (w.count / max) * 100)}%`, opacity: w.count ? 1 : 0.18 }}
                title={`${w.count} session${w.count === 1 ? "" : "s"} from ${w.label}`}
              />
            </div>
            <span className="text-[9px] text-muted-foreground">{w.label.split(" ")[1]}</span>
          </div>
        ))}
      </div>
      <p className="mt-4 text-[11.5px] text-muted-foreground">
        {activeDays} active day{activeDays === 1 ? "" : "s"} recorded in total.
      </p>
    </ChartCard>
  );
}
