import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Link, createFileRoute } from "@tanstack/react-router";
import {
  AlertCircle,
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  Info,
  Loader2,
  Play,
  Sparkles,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import PageHeader from "@/components/app/PageHeader";
import VisualExamWorkbench from "@/components/visual/VisualExamWorkbench";
import { DIFFICULTIES, SUBJECTS } from "@/lib/aha";
import { btnGhost, btnPrimary } from "@/lib/ui";
import { ahaApi } from "@/services/ahaApi";
import { ahaDb } from "@/services/ahaDb";
import type { Difficulty, ExamAttempt, ExamQuestionType } from "@/types/database";

export interface ExamSearch {
  subject?: string;
  topics?: string;
}

export const Route = createFileRoute("/_authed/exam")({
  validateSearch: (search: Record<string, unknown>): ExamSearch => ({
    subject: typeof search.subject === "string" ? search.subject : undefined,
    topics: typeof search.topics === "string" ? search.topics : undefined,
  }),
  component: ExamSimulatorPage,
});

const Q_TYPES: ReadonlyArray<{ key: ExamQuestionType; label: string }> = [
  { key: "mcq", label: "Multiple choice" },
  { key: "short_answer", label: "Short answer" },
  { key: "long_answer", label: "Long answer" },
  { key: "numerical", label: "Numerical" },
  { key: "structured", label: "Structured multi-part" },
  { key: "application", label: "Application" },
];

const BAND_LABEL: Record<string, { label: string; cls: string }> = {
  early_foundation: { label: "Early foundation", cls: "border-rose-500/35 bg-rose-500/10 text-rose-600 dark:text-rose-400" },
  developing: { label: "Developing readiness", cls: "border-amber-500/35 bg-amber-500/10 text-amber-700 dark:text-amber-300" },
  exam_competitive: { label: "Exam competitive", cls: "border-cyan-500/35 bg-cyan-500/10 text-cyan-700 dark:text-cyan-300" },
  strong_readiness: { label: "Strong evidence-based readiness", cls: "border-emerald-500/35 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400" },
};

function fmtClock(sec: number): string {
  const s = Math.max(0, sec);
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return `${String(m).padStart(2, "0")}:${String(rem).padStart(2, "0")}`;
}

function ExamSimulatorPage() {
  const search = Route.useSearch();
  const queryClient = useQueryClient();

  useEffect(() => {
    document.title = "Exam Simulator · AHA";
  }, []);

  const examsQ = useQuery({
    queryKey: ["exams"],
    queryFn: () => ahaDb.listExams(20),
  });

  const conceptsQ = useQuery({
    queryKey: ["concepts", "exam-topics"],
    queryFn: () => ahaDb.listConcepts("updated_at", false, 50),
  });

  const exams = examsQ.data ?? [];
  const concepts = conceptsQ.data ?? [];

  const [examMode, setExamMode] = useState<"standard" | "visual">("standard");
  const [subject, setSubject] = useState(search.subject || "Physics");
  const [topicsInput, setTopicsInput] = useState(search.topics || "Kinematics Equations, Projectile Motion");
  const [difficulty, setDifficulty] = useState<Difficulty>("medium");
  const [durationMinutes, setDurationMinutes] = useState(20);
  const [questionCount, setQuestionCount] = useState(5);
  const [selectedTypes, setSelectedTypes] = useState<ExamQuestionType[]>([
    "mcq",
    "short_answer",
    "numerical",
    "application",
  ]);

  const [activeExam, setActiveExam] = useState<ExamAttempt | null>(null);
  const [viewingReport, setViewingReport] = useState<ExamAttempt | null>(null);
  const [answers, setAnswers] = useState<Record<string, { response: string; time_spent_seconds: number }>>({});
  const [elapsedSec, setElapsedSec] = useState(0);
  const [activeQId, setActiveQId] = useState<string>("");
  const lastTickRef = useRef<number>(Date.now());

  // Live exam timer
  useEffect(() => {
    if (!activeExam || activeExam.status === "completed") return;
    lastTickRef.current = Date.now();
    const timer = window.setInterval(() => {
      const now = Date.now();
      const delta = Math.max(1, Math.round((now - lastTickRef.current) / 1000));
      lastTickRef.current = now;
      setElapsedSec((e) => e + delta);
      if (activeQId) {
        setAnswers((prev) => ({
          ...prev,
          [activeQId]: {
            response: prev[activeQId]?.response ?? "",
            time_spent_seconds: (prev[activeQId]?.time_spent_seconds ?? 0) + delta,
          },
        }));
      }
    }, 1000);
    return () => window.clearInterval(timer);
  }, [activeExam, activeQId]);

  const generateM = useMutation({
    mutationFn: () => {
      const topics = topicsInput
        .split(",")
        .map((t) => t.trim())
        .filter(Boolean);
      return ahaApi.generateExam({
        subject,
        topics: topics.length ? topics : [subject],
        difficulty,
        questionCount,
        durationMinutes,
        questionTypes: selectedTypes.length ? selectedTypes : ["mcq", "short_answer"],
      });
    },
    onSuccess: ({ exam }) => {
      setActiveExam(exam);
      setViewingReport(null);
      setAnswers({});
      setElapsedSec(0);
      setActiveQId(exam.questions[0]?.id || "");
      void queryClient.invalidateQueries({ queryKey: ["exams"] });
    },
  });

  const submitM = useMutation({
    mutationFn: () => {
      if (!activeExam) throw new Error("No active exam");
      return ahaApi.submitExam({
        examId: activeExam.id,
        timeSpentSeconds: elapsedSec,
        answers,
      });
    },
    onSuccess: ({ exam }) => {
      setActiveExam(null);
      setViewingReport(exam);
      void queryClient.invalidateQueries({ queryKey: ["exams"] });
      void queryClient.invalidateQueries({ queryKey: ["insights"] });
    },
  });

  function toggleType(t: ExamQuestionType) {
    setSelectedTypes((prev) =>
      prev.includes(t) ? (prev.length > 1 ? prev.filter((x) => x !== t) : prev) : [...prev, t],
    );
  }

  /* ---------------- View 1: Active Timed Exam Runner ---------------- */
  if (activeExam && activeExam.status === "in_progress") {
    const remaining = activeExam.duration_minutes * 60 - elapsedSec;
    const answeredCount = activeExam.questions.filter((q) => (answers[q.id]?.response || "").trim()).length;
    return (
      <div className="space-y-5">
        <div className="sticky top-14 z-20 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border bg-card/95 px-5 py-3.5 backdrop-blur lg:top-4">
          <div>
            <p className="font-mono text-[9.5px] uppercase tracking-[0.14em] text-primary">
              Timed Examination in Progress · {activeExam.total_marks} marks
            </p>
            <h1 className="text-[16px] font-medium">{activeExam.title}</h1>
          </div>
          <div className="flex items-center gap-3">
            <span
              className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 font-mono text-[12px] font-medium tnum ${
                remaining <= 120
                  ? "border-rose-500/40 bg-rose-500/10 text-rose-500"
                  : "border-border bg-background text-foreground"
              }`}
            >
              <Clock className="h-3.5 w-3.5" /> {fmtClock(remaining)}
            </span>
            <button
              type="button"
              onClick={() => submitM.mutate()}
              disabled={submitM.isPending}
              className={btnPrimary}
            >
              {submitM.isPending ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : "Submit & grade exam"}
            </button>
          </div>
        </div>

        {submitM.isError && (
          <p
            role="alert"
            className="flex items-center gap-2 rounded-xl border border-destructive/30 bg-destructive/5 px-4 py-3 text-[12.5px] text-destructive"
          >
            <AlertCircle className="h-4 w-4 shrink-0" />
            {submitM.error instanceof Error ? submitM.error.message : "Could not grade exam."}
          </p>
        )}

        <p className="text-[12px] text-muted-foreground tnum">
          Answered {answeredCount} of {activeExam.questions.length} questions · Rubrics and model answers are locked
          server-side until submission.
        </p>

        <div className="space-y-4">
          {activeExam.questions.map((q) => {
            const val = answers[q.id]?.response ?? "";
            return (
              <div
                key={q.id}
                onFocus={() => setActiveQId(q.id)}
                className="rounded-2xl border border-border bg-card p-5"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-primary">
                    Question {q.number} · {q.topic} · {q.type.replace(/_/g, " ")}
                  </span>
                  <span className="rounded-full border border-border px-2.5 py-0.5 font-mono text-[10px] tnum">
                    {q.marks} mark{q.marks === 1 ? "" : "s"} · {q.difficulty}
                  </span>
                </div>
                <p className="mt-3 text-[14px] leading-relaxed">{q.prompt}</p>
                {q.sub_parts && q.sub_parts.length > 0 && (
                  <ul className="mt-2 space-y-1 text-[13px] text-muted-foreground">
                    {q.sub_parts.map((sp, i) => (
                      <li key={i}>{sp}</li>
                    ))}
                  </ul>
                )}

                {q.type === "mcq" && q.options.length > 0 ? (
                  <div className="mt-4 grid gap-2 sm:grid-cols-2">
                    {q.options.map((opt) => (
                      <button
                        key={opt}
                        type="button"
                        onClick={() => {
                          setActiveQId(q.id);
                          setAnswers((prev) => ({
                            ...prev,
                            [q.id]: {
                              response: opt,
                              time_spent_seconds: prev[q.id]?.time_spent_seconds ?? 0,
                            },
                          }));
                        }}
                        className={`rounded-xl border px-3.5 py-2.5 text-left text-[12.5px] transition-colors ${
                          val === opt
                            ? "border-primary bg-primary/12 font-medium text-foreground"
                            : "border-border bg-background hover:border-primary/40"
                        }`}
                      >
                        {opt}
                      </button>
                    ))}
                  </div>
                ) : (
                  <textarea
                    value={val}
                    onChange={(e) =>
                      setAnswers((prev) => ({
                        ...prev,
                        [q.id]: {
                          response: e.target.value,
                          time_spent_seconds: prev[q.id]?.time_spent_seconds ?? 0,
                        },
                      }))
                    }
                    rows={q.type === "long_answer" || q.type === "structured" ? 5 : 3}
                    placeholder="Show your reasoning and final answer clearly for full & partial marks…"
                    className="mt-4 w-full resize-y rounded-xl border border-border bg-background p-3.5 text-[13px] outline-none focus:border-primary"
                  />
                )}
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  /* ---------------- View 2: Exam Intelligence Report ---------------- */
  if (viewingReport?.report) {
    const rep = viewingReport.report;
    const band = BAND_LABEL[rep.readiness_band] ?? BAND_LABEL.developing;
    return (
      <div className="space-y-5">
        <PageHeader
          eyebrow="Exam Intelligence Report"
          title={viewingReport.title}
          description={`${viewingReport.subject} · Completed in ${Math.max(1, Math.round(viewingReport.time_spent_seconds / 60))} of ${viewingReport.duration_minutes} minutes`}
          actions={
            <button type="button" onClick={() => setViewingReport(null)} className={btnGhost}>
              <ArrowLeft className="h-3.5 w-3.5" /> Back to Exam Simulator
            </button>
          }
        />

        {/* Score & Readiness Hero */}
        <div className="grid gap-4 lg:grid-cols-[1fr_1.4fr]">
          <section className="rounded-2xl border border-border bg-card p-5">
            <p className="font-mono text-[9.5px] uppercase tracking-[0.14em] text-muted-foreground">
              Overall practice score
            </p>
            <div className="mt-2 flex items-baseline gap-3">
              <span className="text-[32px] font-semibold leading-none tracking-[-0.03em] text-primary tnum">
                {Math.round(viewingReport.overall_score ?? 0)}%
              </span>
              <span className="text-[14px] text-muted-foreground tnum">
                {viewingReport.earned_marks} / {viewingReport.total_marks} marks
              </span>
            </div>
            <span className={`mt-3 inline-flex rounded-full border px-2.5 py-0.5 font-mono text-[9.5px] uppercase ${band.cls}`}>
              {band.label}
            </span>
            <p className="mt-3 text-[12.5px] leading-relaxed text-muted-foreground">{rep.readiness_summary}</p>
            <p className="mt-3 flex items-start gap-1.5 rounded-xl border border-border bg-secondary/40 p-2.5 text-[11px] text-muted-foreground">
              <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-primary" />
              <span>{rep.readiness_disclaimer}</span>
            </p>
          </section>

          <section className="rounded-2xl border border-border bg-card p-5">
            <p className="font-mono text-[9.5px] uppercase tracking-[0.14em] text-muted-foreground">
              Topic-level performance breakdown
            </p>
            <div className="mt-3 h-[210px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={rep.topic_breakdown} margin={{ top: 8, right: 12, left: -12, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" opacity={0.5} />
                  <XAxis dataKey="topic" tick={{ fontSize: 10.5, fill: "hsl(var(--muted-foreground))" }} />
                  <YAxis domain={[0, 100]} unit="%" tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))" }} />
                  <Tooltip
                    formatter={(value) => [`${value}%`, "Score"]}
                    contentStyle={{
                      background: "hsl(var(--card))",
                      border: "1px solid hsl(var(--border))",
                      borderRadius: 12,
                      fontSize: 11.5,
                    }}
                  />
                  <Bar dataKey="percentage" name="Score" fill="#8B5CF6" radius={[8, 8, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </section>
        </div>

        {/* Diagnostic Insights: Gaps, Mistakes, Time Management, Revision Priorities */}
        <div className="grid gap-4 md:grid-cols-2">
          <section className="rounded-2xl border border-border bg-card p-5 space-y-3">
            <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-amber-600 dark:text-amber-400">
              Knowledge gaps &amp; common mistakes
            </p>
            <ul className="space-y-1.5 text-[12px] text-muted-foreground">
              {[...rep.knowledge_gaps, ...rep.common_mistakes].map((item, i) => (
                <li key={i} className="flex items-start gap-2">
                  <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-500" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
            {rep.time_management_analysis && (
              <div className="border-t border-border pt-3">
                <p className="font-mono text-[9.5px] uppercase tracking-[0.14em] text-muted-foreground">
                  Time management analysis
                </p>
                <p className="mt-1.5 text-[12px] leading-relaxed text-muted-foreground">
                  {rep.time_management_analysis}
                </p>
              </div>
            )}
          </section>

          <section className="rounded-2xl border border-border bg-card p-5">
            <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-primary">
              Recommended revision priorities
            </p>
            <div className="mt-3 space-y-2.5">
              {rep.revision_priorities.map((p, i) => (
                <div key={i} className="flex items-start justify-between gap-3 rounded-xl border border-border p-3">
                  <div>
                    <p className="text-[12.5px] font-medium">{p.topic}</p>
                    <p className="mt-0.5 text-[11.5px] text-muted-foreground">{p.reason}</p>
                  </div>
                  <Link
                    to="/learn"
                    search={{ subject: viewingReport.subject, concept: p.topic }}
                    className="inline-flex shrink-0 items-center gap-1 text-[11.5px] font-medium text-primary hover:underline"
                  >
                    Rebuild <ArrowRight className="h-3 w-3" />
                  </Link>
                </div>
              ))}
            </div>
          </section>
        </div>

        {/* Question-by-Question Rubric Marking Audit */}
        <section className="rounded-2xl border border-border bg-card p-5">
          <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-muted-foreground">
            Rubric marking &amp; partial-credit breakdown
          </p>
          <div className="mt-3 space-y-3">
            {rep.question_results.map((qr) => (
              <div key={qr.question_id} className="rounded-xl border border-border bg-background/60 p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-[13px] font-medium">
                    Q{qr.number} · {qr.topic} ({qr.type.replace(/_/g, " ")})
                  </span>
                  <span
                    className={`rounded-full px-2.5 py-0.5 font-mono text-[10.5px] font-medium tnum ${
                      qr.status === "full"
                        ? "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400"
                        : qr.status === "partial"
                          ? "bg-amber-500/15 text-amber-700 dark:text-amber-300"
                          : "bg-rose-500/15 text-rose-600 dark:text-rose-400"
                    }`}
                  >
                    {qr.earned_marks} / {qr.max_marks} marks
                  </span>
                </div>
                <p className="mt-2 text-[12px] text-muted-foreground">
                  <strong className="text-foreground">Your answer:</strong> {qr.student_response || "(unanswered)"}
                </p>
                <p className="mt-1.5 text-[12px] text-muted-foreground">
                  <strong className="text-foreground">Marking decision:</strong> {qr.marking_decision}
                </p>
                {qr.model_answer && (
                  <p className="mt-1.5 text-[12px] text-emerald-700 dark:text-emerald-300">
                    <strong>Model answer:</strong> {qr.model_answer}
                  </p>
                )}
              </div>
            ))}
          </div>
        </section>
      </div>
    );
  }

  /* ---------------- View 3: Exam Builder & Past Reports ---------------- */
  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="AHA Exam Simulator"
        title="Timed examinations with visual & rubric intelligence"
        description="Build custom timed practice exams with partial-credit rubric reports, or take an Interactive Visual Exam with live simulations, diagram labelling, and graph building."
        actions={
          <div className="inline-flex rounded-xl border border-border bg-card p-1">
            <button
              type="button"
              onClick={() => setExamMode("standard")}
              className={`rounded-lg px-3 py-1.5 text-[12px] font-medium transition-colors ${
                examMode === "standard" ? "bg-primary text-white" : "text-muted-foreground hover:text-foreground"
              }`}
            >
              Custom Timed Exams
            </button>
            <button
              type="button"
              onClick={() => setExamMode("visual")}
              className={`rounded-lg px-3 py-1.5 text-[12px] font-medium transition-colors ${
                examMode === "visual" ? "bg-primary text-white" : "text-muted-foreground hover:text-foreground"
              }`}
            >
              Interactive Visual Exam
            </button>
          </div>
        }
      />

      {examMode === "visual" ? (
        <VisualExamWorkbench />
      ) : (
      <div className="grid gap-4 lg:grid-cols-[1.25fr_1fr]">
        <section className="rounded-2xl border border-border bg-card p-5 space-y-4">
          <p className="flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.14em] text-primary">
            <Sparkles className="h-3 w-3" /> Configure new examination
          </p>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="text-[11.5px] font-medium text-muted-foreground">Subject</label>
              <select
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                className="mt-1.5 h-10 w-full rounded-xl border border-border bg-background px-3 text-[13px] outline-none focus:border-primary"
              >
                {SUBJECTS.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="text-[11.5px] font-medium text-muted-foreground">Difficulty</label>
              <select
                value={difficulty}
                onChange={(e) => setDifficulty(e.target.value as Difficulty)}
                className="mt-1.5 h-10 w-full rounded-xl border border-border bg-background px-3 text-[13px] outline-none focus:border-primary"
              >
                {DIFFICULTIES.map((d) => (
                  <option key={d.key} value={d.key}>
                    {d.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="text-[11.5px] font-medium text-muted-foreground">
              Topics (comma-separated)
            </label>
            <input
              value={topicsInput}
              onChange={(e) => setTopicsInput(e.target.value)}
              placeholder="e.g. Kinematics Equations, Projectile Motion, Vectors"
              className="mt-1.5 h-10 w-full rounded-xl border border-border bg-background px-3.5 text-[13px] outline-none focus:border-primary"
            />
            {concepts.length > 0 && (
              <div className="mt-2 flex flex-wrap gap-1.5">
                {concepts
                  .filter((c) => c.subject === subject)
                  .slice(0, 5)
                  .map((c) => (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() =>
                        setTopicsInput((prev) =>
                          prev.toLowerCase().includes(c.name.toLowerCase())
                            ? prev
                            : prev
                              ? `${prev}, ${c.name}`
                              : c.name,
                        )
                      }
                      className="rounded-full border border-border px-2.5 py-0.5 text-[10.5px] text-muted-foreground hover:border-primary/40 hover:text-foreground"
                    >
                      + {c.name}
                    </button>
                  ))}
              </div>
            )}
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="text-[11.5px] font-medium text-muted-foreground">
                Duration ({durationMinutes} minutes)
              </label>
              <input
                type="range"
                min={10}
                max={90}
                step={5}
                value={durationMinutes}
                onChange={(e) => setDurationMinutes(Number(e.target.value))}
                className="mt-2 w-full accent-primary"
              />
            </div>
            <div>
              <label className="text-[11.5px] font-medium text-muted-foreground">
                Questions ({questionCount})
              </label>
              <input
                type="range"
                min={3}
                max={10}
                step={1}
                value={questionCount}
                onChange={(e) => setQuestionCount(Number(e.target.value))}
                className="mt-2 w-full accent-primary"
              />
            </div>
          </div>

          <div>
            <p className="text-[11.5px] font-medium text-muted-foreground">Question formats</p>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {Q_TYPES.map((qt) => {
                const on = selectedTypes.includes(qt.key);
                return (
                  <button
                    key={qt.key}
                    type="button"
                    onClick={() => toggleType(qt.key)}
                    className={`rounded-full border px-3 py-1 text-[11px] transition-colors ${
                      on
                        ? "border-primary bg-primary/10 font-medium text-primary"
                        : "border-border text-muted-foreground hover:border-primary/40"
                    }`}
                  >
                    {qt.label}
                  </button>
                );
              })}
            </div>
          </div>

          {generateM.isError && (
            <p
              role="alert"
              className="flex items-center gap-2 rounded-xl border border-destructive/30 bg-destructive/5 px-3 py-2 text-[12px] text-destructive"
            >
              <AlertCircle className="h-3.5 w-3.5 shrink-0" />
              {generateM.error instanceof Error ? generateM.error.message : "Could not generate exam."}
            </p>
          )}

          <button
            type="button"
            onClick={() => generateM.mutate()}
            disabled={generateM.isPending}
            className={`${btnPrimary} w-full justify-center`}
          >
            {generateM.isPending ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Play className="h-3.5 w-3.5" />
            )}
            {generateM.isPending ? "Authoring exam & marking rubric…" : "Start timed examination"}
          </button>
        </section>

        {/* Past Exam Intelligence Reports */}
        <section className="rounded-2xl border border-border bg-card p-5">
          <p className="flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.14em] text-muted-foreground">
            <ClipboardCheck className="h-3 w-3 text-primary" /> Completed Exam Intelligence Reports
          </p>
          <div className="mt-3 space-y-2.5">
            {examsQ.isLoading ? (
              <div className="h-28 skeleton rounded-xl bg-secondary" />
            ) : exams.length === 0 ? (
              <p className="rounded-xl border border-dashed border-border p-6 text-center text-[12px] text-muted-foreground">
                No exams completed yet. Generate your first timed practice paper to receive a detailed topic &amp;
                rubric breakdown.
              </p>
            ) : (
              exams.map((ex) => (
                <button
                  key={ex.id}
                  type="button"
                  onClick={() => (ex.status === "completed" ? setViewingReport(ex) : setActiveExam(ex))}
                  className="flex w-full items-start justify-between gap-3 rounded-xl border border-border bg-background/60 p-3.5 text-left transition-colors hover:border-primary/45"
                >
                  <div className="min-w-0">
                    <p className="truncate text-[13px] font-medium">{ex.title}</p>
                    <p className="mt-0.5 text-[11px] text-muted-foreground">
                      {ex.subject} · {ex.questions.length} Qs · {ex.duration_minutes}m
                    </p>
                  </div>
                  <div className="shrink-0 text-right">
                    {ex.status === "completed" ? (
                      <>
                        <p className="text-[15px] font-medium text-primary tnum">
                          {Math.round(ex.overall_score ?? 0)}%
                        </p>
                        <p className="inline-flex items-center gap-1 text-[10px] text-emerald-600 dark:text-emerald-400">
                          <CheckCircle2 className="h-2.5 w-2.5" /> Report
                        </p>
                      </>
                    ) : (
                      <span className="rounded-full bg-amber-500/15 px-2 py-0.5 font-mono text-[9.5px] uppercase text-amber-600">
                        Resume
                      </span>
                    )}
                  </div>
                </button>
              ))
            )}
          </div>
        </section>
      </div>
      )}
    </div>
  );
}
