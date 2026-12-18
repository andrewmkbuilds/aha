import { ArrowDownRight, ArrowUpRight, Info, Minus } from "lucide-react";
import { useState } from "react";
import {
  CartesianGrid,
  Line,
  LineChart,
  PolarAngleAxis,
  PolarGrid,
  PolarRadiusAxis,
  Radar,
  RadarChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { GENOME_COLORS, GENOME_SHORT } from "@/lib/aha";
import { chartTooltipStyle } from "@/lib/ui";
import type { GenomeDimensionKey, GenomeHistoryPoint, GenomeSummary } from "@/types/database";

function trendOf(history: GenomeHistoryPoint[], key: GenomeDimensionKey): number | null {
  const points = history.filter((h) => typeof h[key] === "number");
  if (points.length < 2) return null;
  const last = points[points.length - 1][key];
  const prev = points[points.length - 2][key];
  if (typeof last !== "number" || typeof prev !== "number") return null;
  return Math.round(last - prev);
}

export default function GenomePanel({
  genome,
  history = [],
}: {
  genome?: GenomeSummary;
  history?: GenomeHistoryPoint[];
}) {
  const dimensions = genome?.dimensions || [];
  const [active, setActive] = useState<GenomeDimensionKey>("conceptual");
  const current = dimensions.find((d) => d.key === active) || dimensions[0];
  const hasAny = dimensions.some((d) => typeof d.value === "number");

  const radarData = dimensions.map((d) => ({
    axis: GENOME_SHORT[d.key] || d.label,
    value: typeof d.value === "number" ? d.value : 0,
    full: d.label,
  }));

  return (
    <section id="genome" className="rounded-2xl border border-border bg-card p-5 sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-[15px] font-medium tracking-[-0.01em]">Learning genome</h2>
          <p className="mt-1 max-w-xl text-[11.5px] leading-relaxed text-muted-foreground">
            Five independent dimensions measured from your own records. None of them is a measure of
            intelligence.
          </p>
        </div>
        <span className="rounded-full border border-border px-2.5 py-1 font-mono text-[9px] uppercase tracking-[0.12em] text-muted-foreground">
          {genome?.evidence?.answers || 0} graded{" "}
          {(genome?.evidence?.answers || 0) === 1 ? "answer" : "answers"} ·{" "}
          {genome?.evidence?.explanations || 0}{" "}
          {(genome?.evidence?.explanations || 0) === 1 ? "explanation" : "explanations"}
        </span>
      </div>

      {!hasAny ? (
        <div className="mt-6 rounded-xl border border-dashed border-border p-8 text-center">
          <p className="text-[13px] font-medium">Not enough evidence yet</p>
          <p className="mx-auto mt-1.5 max-w-sm text-[12px] leading-relaxed text-muted-foreground">
            Finish a learning session or explain a concept back, and the five dimensions fill in from what you
            actually did.
          </p>
        </div>
      ) : (
        <div className="mt-5 grid gap-5 lg:grid-cols-[340px_1fr] lg:items-start">
          <div className="rounded-xl border border-border bg-background/40 p-2">
            <div className="h-[270px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <RadarChart
                  data={radarData}
                  outerRadius="56%"
                  margin={{ top: 12, right: 34, bottom: 12, left: 34 }}
                >
                  <PolarGrid stroke="rgba(139,92,246,0.22)" />
                  <PolarAngleAxis dataKey="axis" tick={{ fontSize: 10, fill: "#8B8B9E" }} />
                  <PolarRadiusAxis domain={[0, 100]} tick={false} axisLine={false} />
                  <Radar
                    dataKey="value"
                    stroke="#8B5CF6"
                    strokeWidth={2}
                    fill="#8B5CF6"
                    fillOpacity={0.22}
                    isAnimationActive={false}
                  />
                  <Tooltip contentStyle={chartTooltipStyle} formatter={(v: number) => [`${v}%`, "Score"]} />
                </RadarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="space-y-1.5">
            {dimensions.map((d) => {
              const selected = d.key === (current?.key || "");
              const value = typeof d.value === "number" ? d.value : null;
              const delta = trendOf(history, d.key);
              return (
                <button
                  key={d.key}
                  type="button"
                  onClick={() => setActive(d.key)}
                  className={`w-full rounded-xl border px-3.5 py-3 text-left transition-colors ${
                    selected ? "border-primary/50 bg-primary/6" : "border-border hover:border-primary/30"
                  }`}
                >
                  <div className="flex items-center justify-between gap-3">
                    <span className="flex min-w-0 items-center gap-2">
                      <span
                        className="h-2 w-2 shrink-0 rounded-full"
                        style={{ background: GENOME_COLORS[d.key] }}
                      />
                      <span className="truncate text-[12.5px] font-medium">{d.label}</span>
                    </span>
                    <span className="flex shrink-0 items-center gap-2">
                      {delta !== null && (
                        <span
                          className={`inline-flex items-center gap-0.5 text-[10px] ${
                            delta > 0
                              ? "text-emerald-500"
                              : delta < 0
                                ? "text-amber-500"
                                : "text-muted-foreground"
                          }`}
                        >
                          {delta > 0 ? (
                            <ArrowUpRight className="h-3 w-3" />
                          ) : delta < 0 ? (
                            <ArrowDownRight className="h-3 w-3" />
                          ) : (
                            <Minus className="h-3 w-3" />
                          )}
                          {Math.abs(delta)}
                        </span>
                      )}
                      <span className="text-[13px] font-medium tnum">
                        {value === null ? "—" : `${value}%`}
                      </span>
                    </span>
                  </div>
                  <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-secondary">
                    <div
                      className="h-full rounded-full transition-all duration-700"
                      style={{ width: `${value ?? 0}%`, background: GENOME_COLORS[d.key] }}
                    />
                  </div>
                  <p className="mt-1.5 text-[10px] text-muted-foreground">
                    {d.insufficient
                      ? `Low evidence · ${d.sample} sample${d.sample === 1 ? "" : "s"}`
                      : `${d.sample} samples · ${d.basis}`}
                  </p>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {current && (
        <div className="mt-5 grid gap-4 rounded-xl border border-border p-4 lg:grid-cols-[1fr_1.1fr]">
          <div>
            <p className="flex items-center gap-1.5 font-mono text-[9px] uppercase tracking-[0.14em] text-muted-foreground">
              <Info className="h-3 w-3" /> How {current.label.toLowerCase()} is calculated
            </p>
            <p className="mt-2 text-[12.5px] leading-relaxed text-muted-foreground">{current.explanation}</p>
            <p className="mt-2 text-[11px] leading-relaxed text-muted-foreground">
              Evidence: {current.basis.toLowerCase()}.
              {current.insufficient
                ? " Treat this score as provisional until there are at least three data points."
                : ""}
            </p>
          </div>

          <div>
            <p className="font-mono text-[9px] uppercase tracking-[0.14em] text-muted-foreground">History</p>
            {history.filter((h) => typeof h[current.key] === "number").length < 2 ? (
              <p className="mt-3 text-[11.5px] leading-relaxed text-muted-foreground">
                A trend appears once you have two recorded snapshots. Each completed session adds one.
              </p>
            ) : (
              <div className="mt-2 h-[130px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={history} margin={{ top: 6, right: 6, left: -8, bottom: 0 }}>
                    <CartesianGrid stroke="rgba(139,92,246,0.12)" vertical={false} />
                    <XAxis
                      dataKey="label"
                      tick={{ fontSize: 9, fill: "#8B8B9E" }}
                      axisLine={false}
                      tickLine={false}
                      minTickGap={18}
                    />
                    <YAxis
                      domain={[0, 100]}
                      tick={{ fontSize: 9, fill: "#8B8B9E" }}
                      axisLine={false}
                      tickLine={false}
                      width={36}
                    />
                    <Tooltip
                      contentStyle={chartTooltipStyle}
                      formatter={(v: number) => [`${v}%`, current.label]}
                    />
                    <Line
                      type="monotone"
                      dataKey={current.key}
                      stroke={GENOME_COLORS[current.key]}
                      strokeWidth={2.2}
                      dot={{ r: 2.5, strokeWidth: 0, fill: GENOME_COLORS[current.key] }}
                      connectNulls
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
