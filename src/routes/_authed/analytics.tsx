import { useQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { ChartLine } from "lucide-react";
import { useEffect } from "react";
import AccuracyPanel from "@/components/analytics/AccuracyPanel";
import ConsistencyChart from "@/components/analytics/ConsistencyChart";
import MasteryTrend from "@/components/analytics/MasteryTrend";
import MisconceptionList from "@/components/analytics/MisconceptionList";
import SessionTable from "@/components/analytics/SessionTable";
import SubjectBars from "@/components/analytics/SubjectBars";
import EmptyState from "@/components/app/EmptyState";
import PageHeader from "@/components/app/PageHeader";
import { masteryMeta } from "@/lib/aha";
import { ahaDb } from "@/services/ahaDb";

export const Route = createFileRoute("/_authed/analytics")({
  component: AnalyticsPage,
});

function Kpi({
  label,
  value,
  caption,
  color,
}: {
  label: string;
  value: string | number;
  caption: string;
  color: string;
}) {
  return (
    <div className="rounded-2xl border border-border bg-card p-4">
      <p className="font-mono text-[9.5px] uppercase tracking-[0.14em] text-muted-foreground">{label}</p>
      <p className="mt-2.5 text-[24px] font-medium leading-none tracking-[-0.03em] tnum" style={{ color }}>
        {value}
      </p>
      <p className="mt-2 text-[11px] leading-snug text-muted-foreground">{caption}</p>
    </div>
  );
}

function AnalyticsPage() {
  useEffect(() => {
    document.title = "Analytics · AHA";
  }, []);

  const conceptsQ = useQuery({
    queryKey: ["concepts", "mastery-desc"],
    queryFn: () => ahaDb.listConcepts("mastery_score", false, 200),
  });
  const sessionsQ = useQuery({
    queryKey: ["sessions", "all"],
    queryFn: () => ahaDb.listSessions(200),
  });
  const questionsQ = useQuery({
    queryKey: ["questions", "all"],
    queryFn: () => ahaDb.listQuestions(400),
  });
  const misconceptionsQ = useQuery({
    queryKey: ["misconceptions", "all"],
    queryFn: () => ahaDb.listMisconceptions(200),
  });

  const concepts = conceptsQ.data ?? [];
  const sessions = sessionsQ.data ?? [];
  const questions = questionsQ.data ?? [];
  const misconceptions = misconceptionsQ.data ?? [];
  const loading =
    conceptsQ.isLoading || sessionsQ.isLoading || questionsQ.isLoading || misconceptionsQ.isLoading;

  const avgMastery = concepts.length
    ? Math.round(concepts.reduce((n, c) => n + (c.mastery_score || 0), 0) / concepts.length)
    : 0;
  const mastered = concepts.filter((c) => c.mastery_status === "mastered").length;
  const answered = questions.filter((q) => q.is_correct === true || q.is_correct === false);
  const accuracy = answered.length
    ? Math.round((answered.filter((q) => q.is_correct).length / answered.length) * 100)
    : 0;
  const completed = sessions.filter((s) => s.status === "completed").length;

  if (loading) {
    return (
      <div className="space-y-5">
        <PageHeader eyebrow="Analytics" title="Your learning, measured" />
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="h-[100px] skeleton rounded-2xl border border-border bg-card" />
          ))}
        </div>
        <div className="h-[280px] skeleton rounded-2xl border border-border bg-card" />
      </div>
    );
  }

  if (sessions.length === 0 && concepts.length === 0) {
    return (
      <div className="space-y-5">
        <PageHeader
          eyebrow="Analytics"
          title="Your learning, measured"
          description="Every number here comes from your own sessions, answers and diagnoses."
        />
        <EmptyState
          icon={ChartLine}
          title="Nothing measured yet"
          body="Complete a learning session and this page fills with your mastery progression, accuracy and misconceptions."
        />
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Analytics"
        title="Your learning, measured"
        description="Every number here comes from your own sessions, answers and diagnoses — no placeholder or fabricated data."
      />

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Kpi
          label="Overall mastery"
          value={`${avgMastery}%`}
          caption={`Across ${concepts.length} tracked concept${concepts.length === 1 ? "" : "s"}`}
          color="#8B5CF6"
        />
        <Kpi label="Mastered" value={mastered} caption="Verified by a transfer question" color="#10B981" />
        <Kpi
          label="Quiz accuracy"
          value={`${accuracy}%`}
          caption={`${answered.length} graded answer${answered.length === 1 ? "" : "s"}`}
          color="#22D3EE"
        />
        <Kpi
          label="Sessions"
          value={completed}
          caption={`${sessions.length} started in total`}
          color={masteryMeta("almost_mastered").hex}
        />
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <MasteryTrend sessions={sessions} />
        <SubjectBars concepts={concepts} />
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <AccuracyPanel questions={questions} />
        <ConsistencyChart sessions={sessions} />
      </div>

      <div className="grid gap-4 lg:grid-cols-[1fr_1.2fr]">
        <MisconceptionList misconceptions={misconceptions} />
        <SessionTable sessions={sessions} />
      </div>
    </div>
  );
}
