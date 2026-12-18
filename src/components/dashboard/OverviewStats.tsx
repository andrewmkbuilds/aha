import { ArrowUpRight, BookOpen, Target, Trophy, type LucideIcon } from "lucide-react";
import type { Concept, LearningSession } from "@/types/database";

function Stat({
  label,
  value,
  caption,
  icon: Icon,
  accent,
}: {
  label: string;
  value: number;
  caption: string;
  icon: LucideIcon;
  accent: string;
}) {
  return (
    <div className="rounded-2xl border border-border bg-card p-4">
      <div className="flex items-center justify-between">
        <p className="font-mono text-[9.5px] uppercase tracking-[0.14em] text-muted-foreground">{label}</p>
        <Icon className="h-3.5 w-3.5" style={{ color: accent }} />
      </div>
      <p className="mt-3 text-[26px] font-medium leading-none tracking-[-0.03em] tnum">{value}</p>
      <p className="mt-2 text-[11.5px] leading-snug text-muted-foreground">{caption}</p>
    </div>
  );
}

export interface ActivityDay {
  key: string;
  label: string;
  count: number;
}

export default function OverviewStats({
  concepts,
  sessions,
  activity,
  loading,
}: {
  concepts: Concept[];
  sessions: LearningSession[];
  activity: ActivityDay[];
  loading: boolean;
}) {
  if (loading) {
    return (
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="h-[112px] skeleton rounded-2xl border border-border bg-card" />
        ))}
      </div>
    );
  }

  const mastered = concepts.filter((c) => c.mastery_status === "mastered").length;
  const inProgress = concepts.filter((c) =>
    ["learning", "needs_improvement", "almost_mastered"].includes(c.mastery_status),
  ).length;
  const completed = sessions.filter((s) => s.status === "completed").length;
  const totalActivity = activity.reduce((n, d) => n + d.count, 0);
  const max = Math.max(1, ...activity.map((d) => d.count));

  return (
    <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
      <Stat
        label="Mastered"
        value={mastered}
        caption="Concepts with verified understanding"
        icon={Trophy}
        accent="#10B981"
      />
      <Stat
        label="In progress"
        value={inProgress}
        caption="Concepts still being rebuilt"
        icon={Target}
        accent="#8B5CF6"
      />
      <Stat
        label="Sessions"
        value={completed}
        caption="Learning sessions completed"
        icon={BookOpen}
        accent="#22D3EE"
      />
      <div className="rounded-2xl border border-border bg-card p-4">
        <div className="flex items-center justify-between">
          <p className="font-mono text-[9.5px] uppercase tracking-[0.14em] text-muted-foreground">
            Last 14 days
          </p>
          <ArrowUpRight className="h-3.5 w-3.5 text-[#6366F1]" />
        </div>
        <div className="mt-3 flex h-[34px] items-end gap-[3px]">
          {activity.map((d) => (
            <span
              key={d.key}
              title={`${d.count} session${d.count === 1 ? "" : "s"} on ${d.label}`}
              className="flex-1 rounded-sm bg-primary/75"
              style={{ height: `${Math.max(8, (d.count / max) * 100)}%`, opacity: d.count ? 1 : 0.18 }}
            />
          ))}
        </div>
        <p className="mt-2 text-[11.5px] leading-snug text-muted-foreground">
          {totalActivity
            ? `${totalActivity} session${totalActivity === 1 ? "" : "s"} recorded`
            : "No activity yet"}
        </p>
      </div>
    </div>
  );
}
