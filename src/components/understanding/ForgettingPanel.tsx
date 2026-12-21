import { Link } from "@tanstack/react-router";
import { Calendar, Clock, Compass, GitBranch, Layers, Radar, Sparkles } from "lucide-react";
import { useMemo, useState } from "react";
import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import StartConceptButton from "@/components/learn/StartConceptButton";
import { FORGETTING } from "@/lib/aha";
import { matchVisualTemplate } from "@/lib/visualEngine";
import type { DailyMemoryMission, ForgettingItem, ForgettingStatus } from "@/types/database";

const ORDER: ReadonlyArray<ForgettingStatus> = ["needs_review", "at_risk", "reinforce", "strong"];
const LINE_COLORS = ["#F43F5E", "#F59E0B", "#22D3EE", "#8B5CF6"];

export default function ForgettingPanel({
  items = [],
  missions = [],
}: {
  items?: ForgettingItem[];
  missions?: DailyMemoryMission[];
}) {
  const [filter, setFilter] = useState<"all" | ForgettingStatus>("all");
  const [activeCardId, setActiveCardId] = useState<string | null>(null);
  const [cardFlipped, setCardFlipped] = useState(false);

  const grouped = useMemo(() => {
    const map: Record<ForgettingStatus, number> = { strong: 0, reinforce: 0, at_risk: 0, needs_review: 0 };
    items.forEach((i) => {
      map[i.status] = (map[i.status] || 0) + 1;
    });
    return map;
  }, [items]);

  const visible = items.filter((i) => filter === "all" || i.status === filter);

  // Build 14-day Retention Timeline chart data for top 4 most-at-risk concepts
  const timelineConcepts = useMemo(() => items.filter((i) => i.forecast?.length).slice(0, 4), [items]);
  const timelineData = useMemo(() => {
    if (!timelineConcepts.length) return [];
    const labels = ["Today", "+3d", "+7d", "+14d"];
    return labels.map((label, idx) => {
      const point: Record<string, string | number> = { label };
      timelineConcepts.forEach((c) => {
        point[c.name] = c.forecast?.[idx]?.retention ?? c.retention;
      });
      return point;
    });
  }, [timelineConcepts]);

  return (
    <section id="radar" className="rounded-2xl border border-border bg-card p-5 sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="flex items-center gap-2 text-[15px] font-medium tracking-[-0.01em]">
            <Radar className="h-4 w-4 text-[#22D3EE]" /> Forgetting Radar 2.0
          </h2>
          <p className="mt-1 max-w-xl text-[11.5px] leading-relaxed text-muted-foreground">
            Explainable retention forecast, daily memory missions, smart review scheduling, and prerequisite
            recovery built from your recorded mastery, timing, and errors.
          </p>
        </div>
        <span className="rounded-full border border-[#22D3EE]/40 bg-[#22D3EE]/8 px-2.5 py-1 font-mono text-[9px] uppercase tracking-[0.12em] text-[#0891B2] dark:text-[#22D3EE]">
          heuristic forecast, not a measurement
        </span>
      </div>

      <div className="mt-4 grid grid-cols-2 gap-2 lg:grid-cols-4">
        {ORDER.map((key) => {
          const meta = FORGETTING[key];
          const active = filter === key;
          return (
            <button
              key={key}
              type="button"
              onClick={() => setFilter(active ? "all" : key)}
              className={`rounded-xl border px-3 py-2.5 text-left transition-colors ${
                active ? "border-primary/60 bg-primary/8" : "border-border hover:border-primary/30"
              }`}
            >
              <p className="flex items-center gap-1.5 text-[10px] text-muted-foreground">
                <span className="h-1.5 w-1.5 rounded-full" style={{ background: meta.hex }} />
                {meta.label}
              </p>
              <p className="mt-1 text-[19px] font-medium leading-none tnum" style={{ color: meta.hex }}>
                {grouped[key] || 0}
              </p>
            </button>
          );
        })}
      </div>

      {/* Visual Memory Landscape & Interactive Visual Flashcards */}
      {items.length > 0 && (
        <div className="mt-5 grid gap-3 lg:grid-cols-[1.45fr_1fr]">
          <div className="rounded-xl border border-border bg-[#0C0E18] p-4">
            <div className="flex items-center justify-between gap-2">
              <p className="font-mono text-[9.5px] uppercase tracking-[0.14em] text-[#22D3EE]">
                Visual Memory Landscape · Click any concept orb
              </p>
              <span className="font-mono text-[9px] text-slate-400">Elevation = est. retention %</span>
            </div>
            <svg viewBox="0 0 460 155" className="mt-2 h-[150px] w-full" role="img" aria-label="Visual memory retention landscape">
              {/* Horizon elevation terrain */}
              <path d="M 0 135 Q 90 115, 190 92 T 370 52 L 460 36 L 460 155 L 0 155 Z" fill="rgba(139,92,246,0.12)" />
              <path d="M 0 135 Q 90 115, 190 92 T 370 52 L 460 36" fill="none" stroke="rgba(139,92,246,0.45)" strokeWidth="2" />
              <text x="12" y="147" fill="#FB7185" fontSize="8.5" fontFamily="monospace">RECOVERY VALLEY</text>
              <text x="358" y="24" fill="#34D399" fontSize="8.5" fontFamily="monospace">HIGH GROUND</text>

              {items.slice(0, 10).map((item, idx) => {
                const ret = Math.max(8, Math.min(98, item.retention));
                const x = 36 + (ret / 100) * 388;
                const y = 132 - (ret / 100) * 92 + ((idx % 3) - 1) * 10;
                const meta = FORGETTING[item.status] || FORGETTING.reinforce;
                const selected = (activeCardId ?? items[0]?.id) === item.id;
                return (
                  <g
                    key={item.id}
                    className="cursor-pointer"
                    onClick={() => {
                      setActiveCardId(item.id);
                      setCardFlipped(false);
                    }}
                  >
                    {selected && <circle cx={x} cy={y} r="14" fill={meta.hex} opacity="0.22" />}
                    <circle cx={x} cy={y} r={selected ? 8 : 6} fill={meta.hex} stroke="#F8FAFC" strokeWidth={selected ? 2 : 1} />
                    {selected && (
                      <text x={Math.min(390, Math.max(70, x))} y={y - 13} textAnchor="middle" fill="#F8FAFC" fontSize="9.5" fontWeight="600">
                        {item.name} ({item.retention}%)
                      </text>
                    )}
                  </g>
                );
              })}
            </svg>
          </div>

          {(() => {
            const cardItem = items.find((i) => i.id === activeCardId) ?? items[0];
            if (!cardItem) return null;
            const visualMatch = matchVisualTemplate(cardItem.subject, cardItem.name);
            const weakPre = cardItem.weakPrerequisites?.[0];
            return (
              <div className="flex flex-col justify-between rounded-xl border border-primary/25 bg-background/70 p-4">
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1 font-mono text-[9.5px] uppercase tracking-[0.14em] text-primary">
                      <Layers className="h-3 w-3" /> Visual Memory Flashcard
                    </span>
                    <span className="font-mono text-[10px] text-muted-foreground">{cardItem.retention}% est.</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setCardFlipped((f) => !f)}
                    className="mt-2.5 w-full rounded-xl border border-border bg-card p-3.5 text-left transition-colors hover:border-primary/50"
                  >
                    {!cardFlipped ? (
                      <>
                        <p className="font-mono text-[9px] uppercase text-muted-foreground">Front · Recall Cue (tap to flip)</p>
                        <p className="mt-1 text-[14px] font-medium text-foreground">{cardItem.name}</p>
                        <p className="mt-1 text-[11.5px] text-muted-foreground">
                          {visualMatch
                            ? visualMatch.miniChallenge.prompt
                            : `Explain the core cause-and-effect behind ${cardItem.name} in 1 sentence.`}
                        </p>
                      </>
                    ) : (
                      <>
                        <p className="font-mono text-[9px] uppercase text-emerald-500">Back · Visual Anchor &amp; Recovery</p>
                        <p className="mt-1 text-[12px] text-foreground">
                          {visualMatch
                            ? visualMatch.miniChallenge.explanation
                            : cardItem.factors.slice(0, 2).join(" · ")}
                        </p>
                        {weakPre && (
                          <p className="mt-2 rounded-lg border border-amber-500/30 bg-amber-500/10 px-2.5 py-1.5 text-[11px] text-amber-700 dark:text-amber-300">
                            Prerequisite Recovery: rebuild <strong>{weakPre.name}</strong> ({weakPre.mastery}%) first!
                          </p>
                        )}
                      </>
                    )}
                  </button>
                </div>
                <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => setCardFlipped((f) => !f)}
                    className="text-[11px] font-medium text-primary hover:underline"
                  >
                    {cardFlipped ? "Show cue" : "Flip flashcard"}
                  </button>
                  {visualMatch && (
                    <Link
                      to="/explore"
                      search={{ template: visualMatch.templateId }}
                      className="inline-flex items-center gap-1 rounded-full border border-primary/35 bg-primary/10 px-2.5 py-1 text-[10.5px] font-medium text-primary hover:bg-primary hover:text-white"
                    >
                      <Compass className="h-3 w-3" /> Open visual model
                    </Link>
                  )}
                </div>
              </div>
            );
          })()}
        </div>
      )}

      {/* Daily Memory Missions */}
      {missions.length > 0 && (
        <div className="mt-5 rounded-xl border border-primary/25 bg-primary/[0.04] p-4">
          <p className="flex items-center gap-1.5 font-mono text-[9.5px] uppercase tracking-[0.14em] text-primary">
            <Sparkles className="h-3 w-3" /> Daily Memory Missions
          </p>
          <div className="mt-3 grid gap-2.5 sm:grid-cols-2">
            {missions.slice(0, 4).map((m) => (
              <div
                key={m.id}
                className="flex flex-col justify-between rounded-xl border border-border bg-card p-3"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <p className="truncate text-[12.5px] font-medium">{m.concept}</p>
                    <span className="inline-flex shrink-0 items-center gap-1 text-[10.5px] text-muted-foreground tnum">
                      <Clock className="h-3 w-3" /> {m.estimatedMinutes}m
                    </span>
                  </div>
                  <p className="mt-1 text-[11px] leading-relaxed text-muted-foreground">{m.rationale}</p>
                </div>
                <div className="mt-2.5 flex items-center justify-between gap-2">
                  <span className="font-mono text-[9.5px] uppercase text-muted-foreground">
                    {m.subject} · {m.retention}% est.
                  </span>
                  <StartConceptButton
                    subject={m.subject}
                    concept={m.concept}
                    label="Start mission"
                    className="inline-flex h-7 items-center rounded-full border border-primary/40 bg-primary/10 px-2.5 text-[10.5px] font-medium text-primary hover:bg-primary hover:text-white"
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 14-day Retention Forecast Timeline */}
      {timelineData.length > 0 && (
        <div className="mt-5 rounded-xl border border-border bg-background/50 p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-[12.5px] font-medium">14-day projected retention timeline (without review)</p>
            <div className="flex flex-wrap gap-3">
              {timelineConcepts.map((c, idx) => (
                <span key={c.id} className="inline-flex items-center gap-1.5 text-[10.5px] text-muted-foreground">
                  <span className="h-2 w-2 rounded-full" style={{ background: LINE_COLORS[idx % LINE_COLORS.length] }} />
                  {c.name}
                </span>
              ))}
            </div>
          </div>
          <div className="mt-3 h-[180px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={timelineData} margin={{ top: 8, right: 12, left: -12, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" opacity={0.5} />
                <XAxis dataKey="label" tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))" }} />
                <YAxis domain={[0, 100]} tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))" }} unit="%" />
                <Tooltip
                  contentStyle={{
                    background: "hsl(var(--card))",
                    border: "1px solid hsl(var(--border))",
                    borderRadius: 12,
                    fontSize: 11.5,
                  }}
                />
                {timelineConcepts.map((c, idx) => (
                  <Line
                    key={c.id}
                    type="monotone"
                    dataKey={c.name}
                    stroke={LINE_COLORS[idx % LINE_COLORS.length]}
                    strokeWidth={2}
                    dot={{ r: 3 }}
                  />
                ))}
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      {items.length === 0 ? (
        <div className="mt-4 rounded-xl border border-dashed border-border p-8 text-center">
          <p className="text-[13px] font-medium">Nothing to predict yet</p>
          <p className="mx-auto mt-1.5 max-w-sm text-[12px] leading-relaxed text-muted-foreground">
            The radar needs at least one studied concept. It appears after your first completed session.
          </p>
        </div>
      ) : visible.length === 0 ? (
        <div className="mt-4 rounded-xl border border-dashed border-border p-6 text-center">
          <p className="text-[12.5px] text-muted-foreground">
            No concepts match this filter.{" "}
            <button
              type="button"
              onClick={() => setFilter("all")}
              className="font-medium text-primary underline-offset-4 hover:underline"
            >
              Show all
            </button>
          </p>
        </div>
      ) : (
        <div className="mt-4 space-y-2">
          {visible.slice(0, 10).map((item) => {
            const meta = FORGETTING[item.status] || FORGETTING.reinforce;
            return (
              <div key={item.id} className="rounded-xl border border-border p-3.5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="truncate text-[12.5px] font-medium">{item.name}</p>
                    <p className="mt-0.5 truncate text-[10.5px] text-muted-foreground">
                      {item.subject}
                      {item.topic ? ` · ${item.topic}` : ""} · reviewed{" "}
                      {item.daysSince < 1 ? "today" : `${Math.round(item.daysSince)}d ago`}
                      {item.halfLifeDays ? ` · half-life ~${item.halfLifeDays}d` : ""}
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    {item.nextReviewDate && (
                      <span className="hidden items-center gap-1 rounded-full border border-border px-2 py-0.5 text-[10px] text-muted-foreground sm:inline-flex">
                        <Calendar className="h-2.5 w-2.5" />
                        {item.nextReviewInDays === 0 ? "Review today" : `Next: ${item.nextReviewDate}`}
                      </span>
                    )}
                    <span className="text-[11px] font-medium tnum" style={{ color: meta.hex }}>
                      {item.retention}%
                    </span>
                    <StartConceptButton
                      subject={item.subject}
                      concept={item.name}
                      label="Revise"
                      className="inline-flex h-7 items-center rounded-full border border-border px-2.5 text-[10.5px] transition-colors hover:border-primary/40"
                    />
                  </div>
                </div>
                <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-secondary">
                  <div
                    className="h-full rounded-full transition-all duration-700"
                    style={{ width: `${item.retention}%`, background: meta.hex }}
                  />
                </div>
                <p className="mt-2 text-[10.5px] leading-relaxed text-muted-foreground">
                  {item.factors.slice(0, 3).join(" · ")}
                </p>

                {/* Knowledge Recovery: shaky prerequisite callout */}
                {item.weakPrerequisites && item.weakPrerequisites.length > 0 && item.retention < 70 && (
                  <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-amber-500/25 bg-amber-500/[0.06] px-3 py-2 text-[11px]">
                    <span className="flex items-center gap-1.5 text-amber-700 dark:text-amber-300">
                      <GitBranch className="h-3 w-3 shrink-0" />
                      Knowledge Recovery: weak prerequisite{" "}
                      <strong>{item.weakPrerequisites[0].name}</strong>
                      {item.weakPrerequisites[0].mastery !== null
                        ? ` (${item.weakPrerequisites[0].mastery}%)`
                        : " (unstudied)"}
                    </span>
                    <StartConceptButton
                      subject={item.subject}
                      concept={item.weakPrerequisites[0].name}
                      label="Recover prerequisite"
                      className="text-[10.5px] font-medium text-primary hover:underline"
                    />
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      <p className="mt-3 text-[10.5px] leading-relaxed text-muted-foreground">
        Forgetting Radar 2.0 uses a transparent exponential decay heuristic combining mastery, verification status,
        incorrect answers, and hints. It predicts retention risk; it is not a validated psychometric model.
      </p>
    </section>
  );
}
