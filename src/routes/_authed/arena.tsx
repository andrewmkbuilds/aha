import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Link, createFileRoute } from "@tanstack/react-router";
import {
  AlertCircle,
  ArrowRight,
  Award,
  CheckCircle2,
  Flame,
  Loader2,
  Shield,
  Sparkles,
  Swords,
  Target,
  Trophy,
  XCircle,
} from "lucide-react";
import { useEffect, useState } from "react";
import PageHeader from "@/components/app/PageHeader";
import { SUBJECTS } from "@/lib/aha";
import { btnGhost, btnPrimary } from "@/lib/ui";
import { ahaApi } from "@/services/ahaApi";
import type { ArenaRun, Difficulty } from "@/types/database";

export const Route = createFileRoute("/_authed/arena")({
  component: KnowledgeArenaPage,
});

const TIER_ORDER = ["beginner", "intermediate", "advanced", "mastery"] as const;

function KnowledgeArenaPage() {
  const queryClient = useQueryClient();

  useEffect(() => {
    document.title = "Knowledge Arena · AHA";
  }, []);

  const arenaQ = useQuery({
    queryKey: ["arena-state"],
    queryFn: () => ahaApi.getArenaState(),
    staleTime: 30 * 1000,
  });

  const [subject, setSubject] = useState<string>(SUBJECTS[0]);
  const [difficulty, setDifficulty] = useState<Difficulty>("medium");
  const [activeRun, setActiveRun] = useState<ArenaRun | null>(null);
  const [answerText, setAnswerText] = useState("");

  const startM = useMutation({
    mutationFn: (runType: ArenaRun["run_type"]) =>
      ahaApi.startArenaRun({ runType, subject, difficulty }),
    onSuccess: ({ run }) => {
      setActiveRun(run);
      setAnswerText("");
      void queryClient.invalidateQueries({ queryKey: ["arena-state"] });
    },
  });

  const submitM = useMutation({
    mutationFn: ({ runId, stageIndex, response }: { runId: string; stageIndex: number; response: string }) =>
      ahaApi.submitArenaAnswer({ runId, stageIndex, response }),
    onSuccess: ({ run }) => {
      setActiveRun(run);
      setAnswerText("");
      void queryClient.invalidateQueries({ queryKey: ["arena-state"] });
    },
  });

  const data = arenaQ.data;
  const activeStage = activeRun
    ? activeRun.stages.find((s) => s.is_correct === undefined || s.is_correct === null) ?? null
    : null;

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="AHA Knowledge Arena"
        title="Challenge understanding, earn verified mastery"
        description="Daily weakness drills, multi-stage Boss Battles connecting multiple concepts, subject missions, and outcome-based achievements — never mindless click streaks."
      />

      {/* Top Progression Strip */}
      {data && (
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <div className="rounded-2xl border border-border bg-card p-4">
            <p className="flex items-center gap-1.5 font-mono text-[9.5px] uppercase tracking-[0.14em] text-muted-foreground">
              <Flame className="h-3 w-3 text-amber-500" /> Verified Streak
            </p>
            <p className="mt-2 text-[24px] font-medium leading-none tnum">
              {data.progress.verified_streak} day{data.progress.verified_streak === 1 ? "" : "s"}
            </p>
            <p className="mt-1 text-[11px] text-muted-foreground">Best: {data.progress.longest_streak} days</p>
          </div>
          <div className="rounded-2xl border border-border bg-card p-4">
            <p className="flex items-center gap-1.5 font-mono text-[9.5px] uppercase tracking-[0.14em] text-muted-foreground">
              <Shield className="h-3 w-3 text-primary" /> Difficulty Tier
            </p>
            <p className="mt-2 text-[22px] font-medium capitalize leading-none">
              {data.progress.difficulty_tier}
            </p>
            <div className="mt-2 flex gap-1">
              {TIER_ORDER.map((t, i) => (
                <span
                  key={t}
                  className={`h-1.5 flex-1 rounded-full ${
                    i <= TIER_ORDER.indexOf(data.progress.difficulty_tier) ? "bg-primary" : "bg-secondary"
                  }`}
                />
              ))}
            </div>
          </div>
          <div className="rounded-2xl border border-border bg-card p-4">
            <p className="flex items-center gap-1.5 font-mono text-[9.5px] uppercase tracking-[0.14em] text-muted-foreground">
              <Swords className="h-3 w-3 text-rose-500" /> Bosses Cleared
            </p>
            <p className="mt-2 text-[24px] font-medium leading-none tnum">{data.progress.bosses_defeated}</p>
            <p className="mt-1 text-[11px] text-muted-foreground">Multi-concept synthesis runs</p>
          </div>
          <div className="rounded-2xl border border-border bg-card p-4">
            <p className="flex items-center gap-1.5 font-mono text-[9.5px] uppercase tracking-[0.14em] text-muted-foreground">
              <Trophy className="h-3 w-3 text-emerald-500" /> Achievements
            </p>
            <p className="mt-2 text-[24px] font-medium leading-none tnum">
              {data.achievements.filter((a) => a.unlocked).length} / {data.achievements.length}
            </p>
            <p className="mt-1 text-[11px] text-muted-foreground">Strictly outcome-based</p>
          </div>
        </div>
      )}

      {/* Active Arena Run / Boss Battle Stage */}
      {activeRun && (
        <section className="rounded-2xl border border-primary/40 bg-card p-5 sm:p-6">
          <div className="flex flex-wrap items-start justify-between gap-3 border-b border-border pb-4">
            <div>
              <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-primary">
                {activeRun.run_type.replace(/_/g, " ")} · {activeRun.subject} · {activeRun.difficulty}
              </span>
              <h2 className="mt-1 text-[17px] font-medium leading-[1.25] tracking-[-0.02em] sm:text-[19px]">
                {activeRun.title}
              </h2>
            </div>
            <div className="flex items-center gap-2">
              <span className="rounded-full border border-border px-3 py-1 font-mono text-[11px] tnum">
                Score: {Math.round(activeRun.score)}%
              </span>
              <button type="button" onClick={() => setActiveRun(null)} className={btnGhost}>
                Close
              </button>
            </div>
          </div>

          {/* Stage progress bar */}
          <div className="mt-4 grid gap-2 sm:grid-cols-4">
            {activeRun.stages.map((st) => (
              <div
                key={st.index}
                className={`rounded-xl border px-3 py-2 text-[11.5px] ${
                  st.is_correct === true
                    ? "border-emerald-500/35 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
                    : st.is_correct === false
                      ? "border-rose-500/35 bg-rose-500/10 text-rose-600 dark:text-rose-400"
                      : activeStage?.index === st.index
                        ? "border-primary bg-primary/10 font-medium"
                        : "border-border text-muted-foreground"
                }`}
              >
                <p className="truncate font-medium">{st.title}</p>
                <p className="truncate text-[10px] opacity-80">{st.concept}</p>
              </div>
            ))}
          </div>

          {activeStage ? (
            <div className="mt-5 space-y-4">
              <div>
                <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-muted-foreground">
                  {activeStage.title} · testing {activeStage.concept}
                </p>
                <p className="mt-2 text-[15px] leading-relaxed">{activeStage.prompt}</p>
              </div>

              {activeStage.type === "multiple_choice" && activeStage.options.length > 0 ? (
                <div className="grid gap-2 sm:grid-cols-2">
                  {activeStage.options.map((opt) => (
                    <button
                      key={opt}
                      type="button"
                      disabled={submitM.isPending}
                      onClick={() =>
                        submitM.mutate({ runId: activeRun.id, stageIndex: activeStage.index, response: opt })
                      }
                      className="rounded-xl border border-border bg-background px-4 py-3 text-left text-[13px] transition-colors hover:border-primary hover:bg-primary/[0.06]"
                    >
                      {opt}
                    </button>
                  ))}
                </div>
              ) : (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (!answerText.trim() || submitM.isPending) return;
                    submitM.mutate({
                      runId: activeRun.id,
                      stageIndex: activeStage.index,
                      response: answerText.trim(),
                    });
                  }}
                  className="flex gap-2"
                >
                  <input
                    value={answerText}
                    onChange={(e) => setAnswerText(e.target.value)}
                    placeholder="Type your answer and reasoning…"
                    className="h-10 flex-1 rounded-xl border border-border bg-background px-3.5 text-[13px] outline-none focus:border-primary"
                  />
                  <button type="submit" disabled={!answerText.trim() || submitM.isPending} className={btnPrimary}>
                    {submitM.isPending ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : "Submit"}
                  </button>
                </form>
              )}

              {submitM.isPending && (
                <p className="flex items-center gap-2 text-[12px] text-muted-foreground">
                  <Loader2 className="h-3.5 w-3.5 animate-spin text-primary" /> Grading stage response…
                </p>
              )}
            </div>
          ) : (
            <div className="mt-5 space-y-3">
              <div
                className={`rounded-xl border p-4 ${
                  activeRun.status === "won"
                    ? "border-emerald-500/35 bg-emerald-500/[0.08]"
                    : "border-amber-500/35 bg-amber-500/[0.08]"
                }`}
              >
                <p className="text-[14px] font-medium">
                  {activeRun.status === "won"
                    ? `Challenge Cleared — ${Math.round(activeRun.score)}% verified accuracy`
                    : `Run Complete (${Math.round(activeRun.score)}%) — Needs ≥65% to count toward verified streak`}
                </p>
                <p className="mt-1 text-[12px] text-muted-foreground">
                  Review each stage feedback below before attempting a higher difficulty tier.
                </p>
              </div>
              {activeRun.stages.map((st) => (
                <div key={st.index} className="rounded-xl border border-border bg-background/60 p-3.5 text-[12px]">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-medium">
                      {st.title} ({st.concept})
                    </span>
                    {st.is_correct ? (
                      <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                    ) : (
                      <XCircle className="h-4 w-4 text-rose-500" />
                    )}
                  </div>
                  {st.feedback && <p className="mt-1 text-muted-foreground">{st.feedback}</p>}
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {/* Challenge Launchers */}
      <section className="rounded-2xl border border-border bg-card p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-primary">
              Launch Arena Challenge
            </p>
            <p className="mt-1 text-[12px] text-muted-foreground">
              Every challenge targets your real weak concepts and recurring misconceptions.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <select
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              aria-label="Arena subject"
              className="h-9 rounded-full border border-border bg-background px-3 text-[12px] outline-none focus:border-primary"
            >
              {SUBJECTS.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
            <select
              value={difficulty}
              onChange={(e) => setDifficulty(e.target.value as Difficulty)}
              aria-label="Arena difficulty"
              className="h-9 rounded-full border border-border bg-background px-3 text-[12px] outline-none focus:border-primary"
            >
              <option value="easy">Foundation</option>
              <option value="medium">Standard</option>
              <option value="hard">Advanced</option>
            </select>
          </div>
        </div>

        {(startM.isError || submitM.isError) && (
          <p
            role="alert"
            className="mt-3 flex items-center gap-2 rounded-xl border border-destructive/30 bg-destructive/5 px-3 py-2 text-[12px] text-destructive"
          >
            <AlertCircle className="h-3.5 w-3.5 shrink-0" />
            {((startM.error || submitM.error) as Error)?.message || "Could not launch Arena challenge."}
          </p>
        )}

        <div className="mt-4 grid gap-3 md:grid-cols-3">
          {[
            {
              type: "daily_challenge" as const,
              title: "Daily Weakness Challenge",
              desc: "2 sharp questions targeting your lowest-mastery concept and active misconceptions.",
              icon: Target,
            },
            {
              type: "boss_battle" as const,
              title: "Multi-Stage Boss Battle",
              desc: "4 escalating stages connecting prerequisite foundations to cross-concept synthesis.",
              icon: Swords,
            },
            {
              type: "weekly_challenge" as const,
              title: "Weekly Profile Synthesis",
              desc: "3 comprehensive problems drawn from your weekly Cognitive Twin profile.",
              icon: Sparkles,
            },
          ].map((card) => (
            <div key={card.type} className="flex flex-col justify-between rounded-xl border border-border bg-background/60 p-4">
              <div>
                <card.icon className="h-4 w-4 text-primary" />
                <h3 className="mt-2.5 text-[14px] font-medium">{card.title}</h3>
                <p className="mt-1 text-[12px] leading-relaxed text-muted-foreground">{card.desc}</p>
              </div>
              <button
                type="button"
                disabled={startM.isPending}
                onClick={() => startM.mutate(card.type)}
                className={`${btnPrimary} mt-4 w-full justify-center`}
              >
                {startM.isPending ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : "Enter challenge"}
              </button>
            </div>
          ))}
        </div>
      </section>

      {/* Subject Missions & Outcome Achievements */}
      {data && (
        <div className="grid gap-4 lg:grid-cols-[1fr_1.3fr]">
          <section className="rounded-2xl border border-border bg-card p-5">
            <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-muted-foreground">
              Subject Missions
            </p>
            <div className="mt-3 space-y-3">
              {data.subjectMissions.length === 0 ? (
                <p className="text-[12px] text-muted-foreground">
                  Complete your first learning session to unlock personalized Subject Missions.
                </p>
              ) : (
                data.subjectMissions.map((m) => (
                  <div key={m.subject} className="rounded-xl border border-border p-3.5">
                    <div className="flex items-center justify-between text-[12.5px]">
                      <span className="font-medium">{m.subject}</span>
                      <span className="font-mono text-[11px] text-primary tnum">
                        {m.mastered}/{m.target} mastered
                      </span>
                    </div>
                    <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-secondary">
                      <div className="h-full rounded-full bg-primary" style={{ width: `${m.percent}%` }} />
                    </div>
                    {m.nextConcept && (
                      <Link
                        to="/learn"
                        search={{ subject: m.subject, concept: m.nextConcept }}
                        className="mt-2 inline-flex items-center gap-1 text-[11px] text-muted-foreground hover:text-primary"
                      >
                        Next target: {m.nextConcept} <ArrowRight className="h-3 w-3" />
                      </Link>
                    )}
                  </div>
                ))
              )}
            </div>
          </section>

          <section className="rounded-2xl border border-border bg-card p-5">
            <p className="flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.14em] text-muted-foreground">
              <Award className="h-3 w-3 text-primary" /> Outcome-Based Achievements
            </p>
            <div className="mt-3 grid gap-2.5 sm:grid-cols-2">
              {data.achievements.map((a) => (
                <div
                  key={a.key}
                  className={`rounded-xl border p-3.5 ${
                    a.unlocked
                      ? "border-emerald-500/30 bg-emerald-500/[0.05]"
                      : "border-border bg-background/40 opacity-75"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-[12.5px] font-medium">{a.title}</p>
                    <span
                      className={`rounded-full px-2 py-0.5 font-mono text-[8.5px] uppercase ${
                        a.unlocked ? "bg-emerald-500/20 text-emerald-600 dark:text-emerald-400" : "bg-secondary text-muted-foreground"
                      }`}
                    >
                      {a.unlocked ? "Earned" : "Locked"}
                    </span>
                  </div>
                  <p className="mt-1 text-[11px] text-muted-foreground">{a.description}</p>
                  <p className="mt-1.5 text-[10.5px] text-foreground/80">{a.evidence}</p>
                </div>
              ))}
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
