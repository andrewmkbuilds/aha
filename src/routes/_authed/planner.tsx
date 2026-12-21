import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Link, createFileRoute } from "@tanstack/react-router";
import {
  AlertCircle,
  ArrowRight,
  CalendarClock,
  Check,
  Clock,
  Loader2,
  Plus,
  RefreshCw,
  Sparkles,
  Trash2,
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import PageHeader from "@/components/app/PageHeader";
import { SUBJECTS } from "@/lib/aha";
import { useAuth } from "@/lib/AuthContext";
import { btnGhost, btnPrimary } from "@/lib/ui";
import { ahaApi } from "@/services/ahaApi";
import { ahaDb } from "@/services/ahaDb";
import type { StudyPlanItem } from "@/types/database";

export const Route = createFileRoute("/_authed/planner")({
  component: StudyPlannerPage,
});

const ACTIVITY_ROUTE: Record<StudyPlanItem["activity_type"], string> = {
  learn: "/learn",
  revise: "/learn",
  explain: "/explain",
  exam: "/exam",
  arena: "/arena",
  tutor: "/tutor",
};

function StudyPlannerPage() {
  const { user } = useAuth();
  const queryClient = useQueryClient();

  useEffect(() => {
    document.title = "AI Study Planner · AHA";
  }, []);

  const planQ = useQuery({
    queryKey: ["study-plan"],
    queryFn: () => ahaDb.getActiveStudyPlan(),
  });

  const [selectedSubjects, setSelectedSubjects] = useState<string[]>(["Mathematics", "Physics"]);
  const [topicsInput, setTopicsInput] = useState("");
  const [examDate, setExamDate] = useState("");
  const [dailyMinutes, setDailyMinutes] = useState(45);
  const [goals, setGoals] = useState("");
  const [viewMode, setViewMode] = useState<"daily" | "weekly">("weekly");
  const [showBuilder, setShowBuilder] = useState(false);

  // Manual task addition state
  const [newConcept, setNewConcept] = useState("");
  const [newSubject, setNewSubject] = useState<string>(SUBJECTS[0]);
  const [newDate, setNewDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [newMinutes, setNewMinutes] = useState(20);
  const [newActivity, setNewActivity] = useState<StudyPlanItem["activity_type"]>("learn");

  const plan = planQ.data?.plan ?? null;
  const items = useMemo(() => planQ.data?.items ?? [], [planQ.data?.items]);

  const generateM = useMutation({
    mutationFn: () =>
      ahaApi.generateStudyPlan({
        subjects: selectedSubjects.length ? selectedSubjects : ["Mathematics"],
        topics: topicsInput
          .split(",")
          .map((t) => t.trim())
          .filter(Boolean),
        examDate: examDate || null,
        dailyMinutes,
        goals,
      }),
    onSuccess: (res) => {
      queryClient.setQueryData(["study-plan"], res);
      setShowBuilder(false);
    },
  });

  const adaptM = useMutation({
    mutationFn: (trigger: string) => {
      if (!plan) throw new Error("No active plan");
      return ahaApi.adaptStudyPlan({ planId: plan.id, trigger });
    },
    onSuccess: (res) => {
      queryClient.setQueryData(["study-plan"], res);
    },
  });

  const updateItemM = useMutation({
    mutationFn: ({ id, status }: { id: string; status: StudyPlanItem["status"] }) =>
      ahaDb.updateStudyPlanItem(id, { status }),
    onSuccess: () => void queryClient.invalidateQueries({ queryKey: ["study-plan"] }),
  });

  const addItemM = useMutation({
    mutationFn: async () => {
      if (!user || !plan || !newConcept.trim()) return;
      await ahaDb.addStudyPlanItem(user.id, plan.id, {
        scheduled_date: newDate,
        subject: newSubject,
        topic: "",
        concept: newConcept.trim(),
        activity_type: newActivity,
        duration_minutes: newMinutes,
        priority: 2,
        status: "pending",
        rationale: "Added manually to your study plan.",
      });
    },
    onSuccess: () => {
      setNewConcept("");
      void queryClient.invalidateQueries({ queryKey: ["study-plan"] });
    },
  });

  const deleteItemM = useMutation({
    mutationFn: (id: string) => ahaDb.deleteStudyPlanItem(id),
    onSuccess: () => void queryClient.invalidateQueries({ queryKey: ["study-plan"] }),
  });

  const todayStr = new Date().toISOString().slice(0, 10);
  const groupedByDate = useMemo(() => {
    const map = new Map<string, StudyPlanItem[]>();
    items.forEach((item) => {
      const list = map.get(item.scheduled_date) ?? [];
      list.push(item);
      map.set(item.scheduled_date, list);
    });
    return [...map.entries()].sort((a, b) => a[0].localeCompare(b[0]));
  }, [items]);

  const completedCount = items.filter((i) => i.status === "completed").length;
  const missedCount = items.filter((i) => i.status === "missed").length;
  const progressPct = items.length ? Math.round((completedCount / items.length) * 100) : 0;

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="AHA AI Study Planner"
        title="A dynamic schedule that adapts to how you actually perform"
        description="Generates priority-ordered study plans from your exam dates, daily time budget, weak concepts, and forgetting risks — with one-click rebalancing and full manual editing."
        actions={
          <div className="flex flex-wrap gap-2">
            {plan && (
              <button
                type="button"
                disabled={adaptM.isPending}
                onClick={() =>
                  adaptM.mutate(
                    missedCount > 0
                      ? `Rebalance around ${missedCount} missed session(s) and updated forgetting risks`
                      : "Rebalance plan using latest mastery, misconceptions, and exam proximity",
                  )
                }
                className={btnGhost}
              >
                {adaptM.isPending ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <RefreshCw className="h-3.5 w-3.5 text-primary" />}
                Adapt &amp; rebalance
              </button>
            )}
            <button type="button" onClick={() => setShowBuilder((v) => !v)} className={btnPrimary}>
              <Sparkles className="h-3.5 w-3.5" /> {plan ? "New AI plan" : "Build AI plan"}
            </button>
          </div>
        }
      />

      {(generateM.isError || adaptM.isError) && (
        <p
          role="alert"
          className="flex items-center gap-2 rounded-xl border border-destructive/30 bg-destructive/5 px-4 py-3 text-[12.5px] text-destructive"
        >
          <AlertCircle className="h-4 w-4 shrink-0" />
          {((generateM.error || adaptM.error) as Error)?.message || "Could not update study plan."}
        </p>
      )}

      {/* Plan Generator Form */}
      {(!plan || showBuilder) && (
        <section className="rounded-2xl border border-border bg-card p-5 space-y-4">
          <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-primary">
            Generate dynamic study schedule
          </p>
          <div>
            <p className="text-[11.5px] font-medium text-muted-foreground">Subjects</p>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {SUBJECTS.map((s) => {
                const on = selectedSubjects.includes(s);
                return (
                  <button
                    key={s}
                    type="button"
                    onClick={() =>
                      setSelectedSubjects((prev) =>
                        prev.includes(s) ? (prev.length > 1 ? prev.filter((x) => x !== s) : prev) : [...prev, s],
                      )
                    }
                    className={`rounded-full border px-3 py-1 text-[11.5px] transition-colors ${
                      on ? "border-primary bg-primary/10 font-medium text-primary" : "border-border text-muted-foreground"
                    }`}
                  >
                    {s}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            <div>
              <label className="text-[11.5px] font-medium text-muted-foreground">Exam date (optional)</label>
              <input
                type="date"
                value={examDate}
                onChange={(e) => setExamDate(e.target.value)}
                className="mt-1.5 h-10 w-full rounded-xl border border-border bg-background px-3 text-[13px]"
              />
            </div>
            <div>
              <label className="text-[11.5px] font-medium text-muted-foreground">
                Daily budget ({dailyMinutes} min/day)
              </label>
              <input
                type="range"
                min={15}
                max={180}
                step={15}
                value={dailyMinutes}
                onChange={(e) => setDailyMinutes(Number(e.target.value))}
                className="mt-3 w-full accent-primary"
              />
            </div>
            <div>
              <label className="text-[11.5px] font-medium text-muted-foreground">Priority topics</label>
              <input
                value={topicsInput}
                onChange={(e) => setTopicsInput(e.target.value)}
                placeholder="e.g. Quadratics, Projectile Motion"
                className="mt-1.5 h-10 w-full rounded-xl border border-border bg-background px-3 text-[13px]"
              />
            </div>
          </div>

          <div>
            <label className="text-[11.5px] font-medium text-muted-foreground">Personal goals</label>
            <input
              value={goals}
              onChange={(e) => setGoals(e.target.value)}
              placeholder="e.g. Fix recurring sign errors and score above 80% on mock exams"
              className="mt-1.5 h-10 w-full rounded-xl border border-border bg-background px-3.5 text-[13px]"
            />
          </div>

          <button
            type="button"
            disabled={generateM.isPending}
            onClick={() => generateM.mutate()}
            className={btnPrimary}
          >
            {generateM.isPending ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <CalendarClock className="h-3.5 w-3.5" />}
            Generate 7-day adaptive schedule
          </button>
        </section>
      )}

      {/* Active Schedule */}
      {plan && (
        <>
          <section className="rounded-2xl border border-border bg-card p-5">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-primary">
                  Active Plan · {plan.daily_minutes} min/day {plan.exam_date ? `· Exam ${plan.exam_date}` : ""}
                </p>
                <h2 className="mt-1 text-[17px] font-medium">{plan.title}</h2>
                <p className="mt-1 max-w-2xl text-[12.5px] text-muted-foreground">{plan.strategy_summary}</p>
              </div>
              <div className="flex items-center gap-2">
                {(["daily", "weekly"] as const).map((v) => (
                  <button
                    key={v}
                    type="button"
                    onClick={() => setViewMode(v)}
                    className={`rounded-full border px-3 py-1 text-[11.5px] capitalize ${
                      viewMode === v ? "border-primary bg-primary/10 font-medium text-primary" : "border-border text-muted-foreground"
                    }`}
                  >
                    {v} view
                  </button>
                ))}
              </div>
            </div>

            <div className="mt-4 flex items-center gap-3">
              <div className="h-2 flex-1 overflow-hidden rounded-full bg-secondary">
                <div className="h-full rounded-full bg-emerald-500 transition-all" style={{ width: `${progressPct}%` }} />
              </div>
              <span className="font-mono text-[11px] text-muted-foreground tnum">
                {completedCount}/{items.length} done ({progressPct}%)
              </span>
            </div>
          </section>

          <div className="space-y-4">
            {groupedByDate
              .filter(([date]) => viewMode === "weekly" || date === todayStr)
              .map(([date, dayItems]) => (
                <section key={date} className="rounded-2xl border border-border bg-card p-4 sm:p-5">
                  <div className="flex items-center justify-between border-b border-border pb-2.5">
                    <h3 className="text-[13.5px] font-medium">
                      {date === todayStr ? `Today · ${date}` : date}
                    </h3>
                    <span className="inline-flex items-center gap-1 font-mono text-[10.5px] text-muted-foreground tnum">
                      <Clock className="h-3 w-3" />
                      {dayItems.reduce((s, i) => s + i.duration_minutes, 0)} min planned
                    </span>
                  </div>
                  <div className="mt-3 space-y-2">
                    {dayItems.map((item) => (
                      <div
                        key={item.id}
                        className={`flex flex-wrap items-start justify-between gap-3 rounded-xl border p-3.5 ${
                          item.status === "completed"
                            ? "border-emerald-500/25 bg-emerald-500/[0.04] opacity-80"
                            : item.status === "missed"
                              ? "border-amber-500/30 bg-amber-500/[0.04]"
                              : "border-border bg-background/60"
                        }`}
                      >
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="rounded-full bg-primary/10 px-2 py-0.5 font-mono text-[9.5px] uppercase text-primary">
                              {item.activity_type}
                            </span>
                            <span className="text-[13px] font-medium">{item.concept}</span>
                            <span className="text-[11px] text-muted-foreground">
                              {item.subject} · {item.duration_minutes}m
                            </span>
                          </div>
                          {item.rationale && (
                            <p className="mt-1 text-[11.5px] text-muted-foreground">{item.rationale}</p>
                          )}
                        </div>
                        <div className="flex shrink-0 items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() =>
                              updateItemM.mutate({
                                id: item.id,
                                status: item.status === "completed" ? "pending" : "completed",
                              })
                            }
                            aria-label="Toggle completed"
                            className={`inline-flex h-7 items-center gap-1 rounded-full border px-2.5 text-[11px] ${
                              item.status === "completed"
                                ? "border-emerald-500 bg-emerald-500 text-white"
                                : "border-border text-muted-foreground hover:border-emerald-500 hover:text-emerald-500"
                            }`}
                          >
                            <Check className="h-3 w-3" /> {item.status === "completed" ? "Done" : "Mark done"}
                          </button>
                          {item.status === "pending" && (
                            <button
                              type="button"
                              onClick={() => updateItemM.mutate({ id: item.id, status: "missed" })}
                              className="h-7 rounded-full border border-border px-2.5 text-[10.5px] text-muted-foreground hover:border-amber-500 hover:text-amber-500"
                            >
                              Missed
                            </button>
                          )}
                          <Link
                            to={ACTIVITY_ROUTE[item.activity_type] as "/learn"}
                            search={{ subject: item.subject, concept: item.concept }}
                            className="inline-flex h-7 items-center gap-1 rounded-full border border-primary/35 px-2.5 text-[11px] font-medium text-primary hover:bg-primary hover:text-white"
                          >
                            Launch <ArrowRight className="h-2.5 w-2.5" />
                          </Link>
                          <button
                            type="button"
                            onClick={() => deleteItemM.mutate(item.id)}
                            aria-label="Remove task"
                            className="grid h-7 w-7 place-items-center rounded-full text-muted-foreground hover:text-destructive"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </section>
              ))}
          </div>

          {/* Manual Schedule Editor */}
          <section className="rounded-2xl border border-border bg-card p-5">
            <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-muted-foreground">
              Add manual study block
            </p>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!newConcept.trim()) return;
                addItemM.mutate();
              }}
              className="mt-3 grid gap-2.5 sm:grid-cols-2 lg:grid-cols-6"
            >
              <input
                value={newConcept}
                onChange={(e) => setNewConcept(e.target.value)}
                placeholder="Concept or task"
                className="h-9 rounded-xl border border-border bg-background px-3 text-[12.5px] lg:col-span-2"
              />
              <select
                value={newSubject}
                onChange={(e) => setNewSubject(e.target.value)}
                className="h-9 rounded-xl border border-border bg-background px-2.5 text-[12.5px]"
              >
                {SUBJECTS.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
              <input
                type="date"
                value={newDate}
                onChange={(e) => setNewDate(e.target.value)}
                className="h-9 rounded-xl border border-border bg-background px-2.5 text-[12.5px]"
              />
              <select
                value={newActivity}
                onChange={(e) => setNewActivity(e.target.value as StudyPlanItem["activity_type"])}
                className="h-9 rounded-xl border border-border bg-background px-2.5 text-[12.5px]"
              >
                <option value="learn">Learn (6-stage)</option>
                <option value="revise">Revise</option>
                <option value="explain">Explain It Back</option>
                <option value="tutor">Live Tutor</option>
                <option value="exam">Mock Exam</option>
                <option value="arena">Arena</option>
              </select>
              <button type="submit" disabled={!newConcept.trim() || addItemM.isPending} className={`${btnPrimary} h-9 justify-center`}>
                <Plus className="h-3.5 w-3.5" /> Add ({newMinutes}m)
              </button>
            </form>
            <div className="mt-2 flex items-center gap-2 text-[11px] text-muted-foreground">
              <span>Duration:</span>
              {[15, 20, 30, 45].map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setNewMinutes(m)}
                  className={`rounded-full border px-2 py-0.5 ${newMinutes === m ? "border-primary text-primary" : "border-border"}`}
                >
                  {m}m
                </button>
              ))}
            </div>
          </section>

          {/* Adaptation History */}
          {plan.adaptation_log?.length > 0 && (
            <section className="rounded-2xl border border-border bg-card p-5">
              <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-muted-foreground">
                Dynamic adaptation log
              </p>
              <ul className="mt-2.5 space-y-2 text-[12px] text-muted-foreground">
                {plan.adaptation_log.map((entry, idx) => (
                  <li key={idx} className="rounded-lg bg-secondary/40 px-3 py-2">
                    <strong className="text-foreground">{entry.trigger}</strong> — {entry.summary}
                  </li>
                ))}
              </ul>
            </section>
          )}
        </>
      )}
    </div>
  );
}
