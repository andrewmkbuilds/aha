import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import ChartCard from "@/components/analytics/ChartCard";

const tooltipStyle = {
  background: "#13131D",
  border: "1px solid rgba(255,255,255,0.12)",
  borderRadius: 12,
  fontSize: 12,
  color: "#F4F4F8",
  padding: "8px 10px",
};

export default function MasteryTrend({ sessions }) {
  const data = sessions
    .filter((s) => s.status === "completed" && typeof s.mastery_score === "number")
    .sort((a, b) => new Date(a.completed_at || a.created_date) - new Date(b.completed_at || b.created_date))
    .slice(-14)
    .map((s) => ({
      label: new Date(s.completed_at || s.created_date).toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
      }),
      score: Math.round(s.mastery_score || 0),
    }));

  return (
    <ChartCard
      title="Mastery progression"
      subtitle="The mastery score AHA awarded at the end of each completed session."
      empty={data.length < 2 ? "Complete two sessions and your progression appears here." : null}
    >
      <div className="h-[220px] w-full">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={data} margin={{ top: 6, right: 8, left: -22, bottom: 0 }}>
            <CartesianGrid stroke="rgba(139,92,246,0.12)" vertical={false} />
            <XAxis
              dataKey="label"
              tick={{ fontSize: 10, fill: "#8B8B9E" }}
              axisLine={false}
              tickLine={false}
              interval="preserveStartEnd"
              minTickGap={16}
            />
            <YAxis
              domain={[0, 100]}
              tick={{ fontSize: 10, fill: "#8B8B9E" }}
              axisLine={false}
              tickLine={false}
              width={44}
            />
            <Tooltip contentStyle={tooltipStyle} formatter={(v) => [`${v}%`, "Mastery"]} />
            <Line
              type="monotone"
              dataKey="score"
              stroke="#8B5CF6"
              strokeWidth={2.4}
              dot={{ r: 3, fill: "#8B5CF6", strokeWidth: 0 }}
              activeDot={{ r: 5 }}
            />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </ChartCard>
  );
}