import { Link } from "@tanstack/react-router";
import ChartCard from "@/components/analytics/ChartCard";
import { SESSION_STATUS, formatDate, masteryMeta } from "@/lib/aha";
import type { LearningSession } from "@/types/database";

export default function SessionTable({ sessions }: { sessions: LearningSession[] }) {
  return (
    <ChartCard
      title="Session history"
      subtitle="Every session AHA has recorded, with the evidence behind its outcome."
      empty={sessions.length === 0 ? "No sessions yet." : null}
    >
      <div className="overflow-x-auto">
        <table className="w-full min-w-[540px] text-left">
          <thead>
            <tr className="border-b border-border">
              {["Concept", "Subject", "Date", "Status", "Mastery"].map((h) => (
                <th
                  key={h}
                  className="pb-2 font-mono text-[9px] font-normal uppercase tracking-[0.12em] text-muted-foreground"
                >
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {sessions.slice(0, 10).map((s) => {
              const meta = masteryMeta(s.mastery_status);
              return (
                <tr key={s.id} className="border-b border-border/60 last:border-0">
                  <td className="py-2.5 pr-3">
                    <Link
                      to="/learn"
                      search={{ session: s.id }}
                      className="text-[12px] font-medium hover:text-primary"
                    >
                      {s.concept}
                    </Link>
                  </td>
                  <td className="py-2.5 pr-3 text-[11.5px] text-muted-foreground">{s.subject}</td>
                  <td className="py-2.5 pr-3 text-[11.5px] text-muted-foreground">
                    {formatDate(s.created_at)}
                  </td>
                  <td className="py-2.5 pr-3 text-[11.5px] text-muted-foreground">
                    {SESSION_STATUS[s.status] || s.status}
                  </td>
                  <td className="py-2.5 text-[11.5px] tnum" style={{ color: meta.hex }}>
                    {s.status === "completed" ? `${Math.round(s.mastery_score || 0)}%` : "—"}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </ChartCard>
  );
}
