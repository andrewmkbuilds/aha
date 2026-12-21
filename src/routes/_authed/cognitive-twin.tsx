import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Link, createFileRoute } from "@tanstack/react-router";
import {
  Activity,
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Cpu,
  Info,
  Loader2,
  RefreshCw,
  ShieldAlert,
  Sparkles,
  TrendingUp,
} from "lucide-react";
import { useEffect } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import PageHeader from "@/components/app/PageHeader";
import { GENOME_COLORS } from "@/lib/aha";
import { btnGhost, btnPrimary } from "@/lib/ui";
import { ahaApi } from "@/services/ahaApi";

export const Route = createFileRoute("/_authed/cognitive-twin")({
  component: CognitiveTwinPage,
});

function StatPill({ label, value, hint }: { label: string; value: string; hint: string }) {
  return (
    <div className="rounded-2xl border border-border bg-card p-4">
      <p className="font-mono text-[9.5px] uppercase tracking-[0.14em] text-muted-foreground">{label}</p>
      <p className="mt-2 text-[22px] font-medium leading-none tracking-[-0.03em] tnum">{value}</p>
      <p className="mt-1.5 text-[11px] leading-snug text-muted-foreground">{hint}</p>
    </div>
  );
}

function CognitiveTwinPage() {
  const queryClient = useQueryClient();

  useEffect(() => {
    document.title = "Cognitive Twin · AHA";
  }, []);

  const twinQ = useQuery({
    queryKey: ["cognitive-twin"],
    queryFn: () => ahaApi.getCognitiveTwin(),
    staleTime: 60 * 1000,
    refetchOnWindowFocus: false,
  });

  const refreshM = useMutation({
    mutationFn: () => ahaApi.refreshCognitiveTwin(),
    onSuccess: (data) => {
      queryClient.setQueryData(["cognitive-twin"], data);
    },
  });

  const data = twinQ.data;
  const obs = data?.observed;
  const syn = data?.synthesis;

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="AHA Cognitive Twin"
        title="How your mind builds understanding"
        description="A continuously updated, evidence-based model of how you reason, apply, retain, and explain concepts — separating recorded data from AI working hypotheses."
        actions={
          <button
            type="button"
            disabled={refreshM.isPending || twinQ.isLoading}
            onClick={() => refreshM.mutate()}
            className={btnPrimary}
          >
            {refreshM.isPending ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Sparkles className="h-3.5 w-3.5" />
            )}
            {syn ? "Refresh AI synthesis" : "Generate AI synthesis"}
          </button>
        }
      />

      {/* Explicit non-clinical scientific honesty notice */}
      <div className="flex items-start gap-2.5 rounded-2xl border border-border bg-secondary/40 px-4 py-3 text-[12px] text-muted-foreground">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
        <p>
          <strong className="font-medium text-foreground">Evidence-based learning profile, not a clinical test:</strong>{" "}
          {data?.disclaimer ||
            "AHA models observed study interactions (answers, explanations, transfer accuracy, timing). It never diagnoses intelligence, ADHD, learning disabilities, or psychological conditions."}
        </p>
      </div>

      {refreshM.isError && (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-xl border border-destructive/30 bg-destructive/5 px-4 py-3 text-[12.5px] text-destructive"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{refreshM.error instanceof Error ? refreshM.error.message : "Could not synthesize Cognitive Twin."}</span>
        </div>
      )}

      {twinQ.isLoading ? (
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            {[0, 1, 2, 3].map((i) => (
              <div key={i} className="h-24 skeleton rounded-2xl border border-border bg-card" />
            ))}
          </div>
          <div className="h-64 skeleton rounded-2xl border border-border bg-card" />
        </div>
      ) : twinQ.isError || !obs ? (
        <div className="rounded-2xl border border-destructive/30 bg-destructive/5 p-8 text-center">
          <AlertCircle className="mx-auto h-5 w-5 text-destructive" />
          <p className="mt-2 text-[13.5px] font-medium">Could not load Cognitive Twin</p>
          <button type="button" onClick={() => void twinQ.refetch()} className={`${btnGhost} mt-4`}>
            <RefreshCw className="h-3.5 w-3.5" /> Try again
          </button>
        </div>
      ) : (
        <>
          {/* Observed Deterministic Behavioral KPIs */}
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <StatPill
              label="Diagnostic → Transfer"
              value={
                obs.diagnosticAccuracy !== null && obs.transferAccuracy !== null
                  ? `${obs.diagnosticAccuracy}% → ${obs.transferAccuracy}%`
                  : "—"
              }
              hint={
                obs.transferGap !== null
                  ? obs.transferGap > 0
                    ? `${obs.transferGap}pt gap on unseen transfer`
                    : "Transfer matches or beats initial recall"
                  : "Complete a session with transfer verification"
              }
            />
            <StatPill
              label="Avg Response Pace"
              value={obs.avgResponseSeconds !== null ? `${obs.avgResponseSeconds}s` : "—"}
              hint={
                obs.rushingRate !== null
                  ? `${obs.rushingRate}% of timed answers were fast misses (≤12s)`
                  : "Needs timed question history"
              }
            />
            <StatPill
              label="Explanation Quality"
              value={obs.explanationQuality ? `${obs.explanationQuality.avgOverall}/100` : "—"}
              hint={
                obs.explanationQuality
                  ? `Across ${obs.explanationQuality.count} Explain It Back attempt(s)`
                  : "Submit an Explain It Back attempt"
              }
            />
            <StatPill
              label="Hint Reliance"
              value={obs.hintRelianceRate !== null ? `${obs.hintRelianceRate}%` : "—"}
              hint={`${obs.openPatternsCount} open misconception(s) · ${obs.resolvedPatternsCount} resolved`}
            />
          </div>

          {/* A. Thinking Profile — Observed Evidence vs AI Hypotheses */}
          <section className="rounded-2xl border border-border bg-card p-5 sm:p-6">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <p className="flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.16em] text-primary">
                  <Cpu className="h-3 w-3" /> A. Thinking Profile
                </p>
                <h2 className="mt-1 text-[16px] font-medium">
                  {syn?.thinking_profile.headline || "Observed thinking metrics ready for AI synthesis"}
                </h2>
              </div>
              {data?.generated_at && (
                <span className="font-mono text-[10px] text-muted-foreground">
                  Updated {new Date(data.generated_at).toLocaleDateString("en-US", { month: "short", day: "numeric" })}
                </span>
              )}
            </div>

            {syn ? (
              <div className="mt-4 grid gap-4 lg:grid-cols-2">
                <div className="rounded-xl border border-emerald-500/25 bg-emerald-500/[0.04] p-4">
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2 py-0.5 font-mono text-[9px] uppercase tracking-[0.12em] text-emerald-600 dark:text-emerald-400">
                    Observed evidence
                  </span>
                  <p className="mt-2.5 text-[12.5px] leading-relaxed text-foreground">
                    {syn.thinking_profile.observed_summary}
                  </p>
                </div>
                <div className="rounded-xl border border-primary/25 bg-primary/[0.04] p-4">
                  <span className="inline-flex items-center gap-1 rounded-full bg-primary/15 px-2 py-0.5 font-mono text-[9px] uppercase tracking-[0.12em] text-primary">
                    AI working hypotheses (to test)
                  </span>
                  <ul className="mt-2.5 space-y-1.5 text-[12px] leading-relaxed text-muted-foreground">
                    {syn.thinking_profile.ai_hypotheses.map((h, i) => (
                      <li key={i} className="flex items-start gap-2">
                        <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-primary" />
                        <span>{h}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            ) : (
              <p className="mt-3 text-[12.5px] leading-relaxed text-muted-foreground">
                Your quantitative thinking metrics are active below. Click{" "}
                <strong className="text-foreground">Generate AI synthesis</strong> once you have completed at least
                one session or explanation to create an evidence-grounded narrative profile.
              </p>
            )}
          </section>

          {/* B. Strengths & C. Weaknesses */}
          {syn && (
            <div className="grid gap-4 lg:grid-cols-2">
              <section className="rounded-2xl border border-border bg-card p-5">
                <p className="flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.16em] text-emerald-600 dark:text-emerald-400">
                  <CheckCircle2 className="h-3 w-3" /> B. Demonstrated Strengths
                </p>
                <div className="mt-3 space-y-2.5">
                  {syn.strengths.map((s, i) => (
                    <div key={i} className="rounded-xl border border-border bg-background/60 p-3.5">
                      <p className="text-[13px] font-medium">{s.title}</p>
                      <p className="mt-1 text-[12px] leading-relaxed text-muted-foreground">{s.detail}</p>
                      <p className="mt-2 font-mono text-[10px] text-emerald-600 dark:text-emerald-400">
                        Evidence: {s.evidence}
                      </p>
                    </div>
                  ))}
                </div>
              </section>

              <section className="rounded-2xl border border-border bg-card p-5">
                <p className="flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.16em] text-amber-600 dark:text-amber-400">
                  <ShieldAlert className="h-3 w-3" /> C. Recurring Weaknesses
                </p>
                <div className="mt-3 space-y-2.5">
                  {syn.weaknesses.map((w, i) => (
                    <div key={i} className="rounded-xl border border-border bg-background/60 p-3.5">
                      <p className="text-[13px] font-medium">{w.title}</p>
                      <p className="mt-1 text-[12px] leading-relaxed text-muted-foreground">{w.detail}</p>
                      <p className="mt-2 font-mono text-[10px] text-amber-600 dark:text-amber-400">
                        Evidence: {w.evidence}
                      </p>
                    </div>
                  ))}
                </div>
              </section>
            </div>
          )}

          {/* D. Learning Behaviour + Difficulty Progression */}
          <div className="grid gap-4 lg:grid-cols-[1.25fr_1fr]">
            <section className="rounded-2xl border border-border bg-card p-5">
              <p className="flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.16em] text-muted-foreground">
                <Activity className="h-3 w-3 text-primary" /> D. Learning Behaviour Patterns
              </p>
              <div className="mt-3 space-y-2.5">
                {obs.observedBehaviours.length === 0 && !(syn?.learning_behaviours?.length) ? (
                  <p className="text-[12px] text-muted-foreground">
                    Not enough timed interaction history yet. Answer diagnostic, challenge, and transfer questions
                    to surface behavioural signals like pacing and hint reliance.
                  </p>
                ) : (
                  <>
                    {obs.observedBehaviours.map((b, i) => (
                      <div key={`obs-${i}`} className="rounded-xl border border-border bg-background/60 p-3.5">
                        <div className="flex items-center justify-between gap-2">
                          <p className="text-[12.5px] font-medium">{b.signal}</p>
                          <span className="rounded-full border border-border px-2 py-0.5 font-mono text-[9px] uppercase text-muted-foreground">
                            observed
                          </span>
                        </div>
                        <p className="mt-1 text-[11.5px] text-muted-foreground">{b.evidence}</p>
                      </div>
                    ))}
                    {(syn?.learning_behaviours ?? [])
                      .filter((b) => b.basis === "hypothesis")
                      .map((b, i) => (
                        <div key={`hyp-${i}`} className="rounded-xl border border-primary/25 bg-primary/[0.04] p-3.5">
                          <div className="flex items-center justify-between gap-2">
                            <p className="text-[12.5px] font-medium">{b.pattern}</p>
                            <span className="rounded-full bg-primary/15 px-2 py-0.5 font-mono text-[9px] uppercase text-primary">
                              AI hypothesis
                            </span>
                          </div>
                          <p className="mt-1 text-[11.5px] text-muted-foreground">{b.explanation}</p>
                        </div>
                      ))}
                  </>
                )}
              </div>
            </section>

            <section className="rounded-2xl border border-border bg-card p-5">
              <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-muted-foreground">
                Difficulty Progression Accuracy
              </p>
              <div className="mt-3 h-[210px] w-full">
                {obs.byDifficulty.some((d) => d.attempts > 0) ? (
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart
                      data={obs.byDifficulty.map((d) => ({
                        difficulty: d.difficulty.charAt(0).toUpperCase() + d.difficulty.slice(1),
                        accuracy: d.accuracy ?? 0,
                        attempts: d.attempts,
                      }))}
                      margin={{ top: 10, right: 10, left: -16, bottom: 0 }}
                    >
                      <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" opacity={0.5} />
                      <XAxis dataKey="difficulty" tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))" }} />
                      <YAxis domain={[0, 100]} unit="%" tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))" }} />
                      <Tooltip
                        contentStyle={{
                          background: "hsl(var(--card))",
                          border: "1px solid hsl(var(--border))",
                          borderRadius: 12,
                          fontSize: 11.5,
                        }}
                      />
                      <Bar dataKey="accuracy" fill="#8B5CF6" radius={[8, 8, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="grid h-full place-items-center text-[12px] text-muted-foreground">
                    Answer graded questions to plot difficulty progression.
                  </div>
                )}
              </div>
            </section>
          </div>

          {/* E. Learning Recommendations */}
          {syn?.recommendations?.length ? (
            <section className="rounded-2xl border border-border bg-card p-5">
              <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-primary">
                E. Concrete Learning Recommendations
              </p>
              <div className="mt-3 grid gap-3 md:grid-cols-2">
                {syn.recommendations.map((rec, i) => (
                  <div
                    key={i}
                    className="flex flex-col justify-between rounded-xl border border-border bg-background/60 p-4"
                  >
                    <div>
                      <p className="text-[13px] font-medium">{rec.action}</p>
                      <p className="mt-1 text-[12px] leading-relaxed text-muted-foreground">{rec.why}</p>
                    </div>
                    {rec.target_concept && (
                      <div className="mt-3">
                        <Link
                          to="/learn"
                          search={{ subject: rec.target_subject, concept: rec.target_concept }}
                          className="inline-flex items-center gap-1 text-[12px] font-medium text-primary hover:underline"
                        >
                          Work on {rec.target_concept} <ArrowRight className="h-3 w-3" />
                        </Link>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </section>
          ) : null}

          {/* F. Progress Evolution */}
          <section className="rounded-2xl border border-border bg-card p-5 sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.16em] text-muted-foreground">
                  <TrendingUp className="h-3 w-3 text-primary" /> F. Progress Evolution Over Time
                </p>
                <p className="mt-1 text-[12px] text-muted-foreground">
                  Tracks how your 5 Learning Genome dimensions shift across recorded sessions and explanations.
                </p>
              </div>
            </div>
            <div className="mt-4 h-[240px] w-full">
              {data.history.length >= 2 ? (
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={data.history} margin={{ top: 8, right: 16, left: -12, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" opacity={0.5} />
                    <XAxis dataKey="label" tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))" }} />
                    <YAxis domain={[0, 100]} tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))" }} />
                    <Tooltip
                      contentStyle={{
                        background: "hsl(var(--card))",
                        border: "1px solid hsl(var(--border))",
                        borderRadius: 12,
                        fontSize: 11.5,
                      }}
                    />
                    {(["conceptual", "application", "retention", "reasoning", "consistency"] as const).map((k) => (
                      <Line
                        key={k}
                        type="monotone"
                        dataKey={k}
                        stroke={GENOME_COLORS[k]}
                        strokeWidth={2}
                        connectNulls
                        dot={{ r: 3 }}
                      />
                    ))}
                  </LineChart>
                </ResponsiveContainer>
              ) : (
                <div className="grid h-full place-items-center rounded-xl border border-dashed border-border text-[12px] text-muted-foreground">
                  Complete 2+ sessions or explanations to unlock your Cognitive Twin evolution timeline.
                </div>
              )}
            </div>
          </section>
        </>
      )}
    </div>
  );
}
