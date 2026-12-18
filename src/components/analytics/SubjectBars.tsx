import { Bar, BarChart, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import ChartCard from "@/components/analytics/ChartCard";
import { chartTooltipStyle } from "@/lib/ui";
import type { Concept } from "@/types/database";

export default function SubjectBars({ concepts }: { concepts: Concept[] }) {
  const map = new Map<string, { subject: string; score: number; count: number }>();
  concepts.forEach((c) => {
    const key = c.subject || "General";
    const entry = map.get(key) || { subject: key, score: 0, count: 0 };
    entry.score += c.mastery_score || 0;
    entry.count += 1;
    map.set(key, entry);
  });

  const data = [...map.values()]
    .map((v) => ({ subject: v.subject, mastery: Math.round(v.score / v.count), count: v.count }))
    .sort((a, b) => b.mastery - a.mastery)
    .slice(0, 6);

  return (
    <ChartCard
      title="Subject performance"
      subtitle="Average mastery across the concepts you have studied in each subject."
      empty={data.length === 0 ? "No concepts studied yet." : null}
    >
      <div className="h-[220px] w-full">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} layout="vertical" margin={{ top: 4, right: 12, left: 4, bottom: 0 }}>
            <XAxis type="number" domain={[0, 100]} hide />
            <YAxis
              type="category"
              dataKey="subject"
              width={104}
              tick={{ fontSize: 10.5, fill: "#8B8B9E" }}
              axisLine={false}
              tickLine={false}
            />
            <Tooltip
              contentStyle={chartTooltipStyle}
              cursor={{ fill: "rgba(139,92,246,0.08)" }}
              formatter={(v: number) => [`${v}%`, "Average mastery"]}
            />
            <Bar
              dataKey="mastery"
              radius={[6, 6, 6, 6]}
              barSize={14}
              isAnimationActive={false}
              background={{ fill: "rgba(139,92,246,0.08)", radius: 6 }}
            >
              {data.map((d) => (
                <Cell
                  key={d.subject}
                  fill={d.mastery >= 80 ? "#10B981" : d.mastery >= 45 ? "#8B5CF6" : "#F59E0B"}
                />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
    </ChartCard>
  );
}
