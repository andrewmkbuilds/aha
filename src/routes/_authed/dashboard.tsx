import { useQuery } from "@tanstack/react-query";
import { Link, createFileRoute } from "@tanstack/react-router";
import {
  ArrowRight,
  Brain,
  CalendarClock,
  ClipboardCheck,
  Cpu,
  FlaskConical,
  Mic,
  Network,
  Plus,
  Swords,
} from "lucide-react";
import { useEffect, useMemo } from "react";
import PageHeader from "@/components/app/PageHeader";
import ActivityList from "@/components/dashboard/ActivityList";
import ContinueLearning from "@/components/dashboard/ContinueLearning";
import MapPreview from "@/components/dashboard/MapPreview";
import OverviewStats, { type ActivityDay } from "@/components/dashboard/OverviewStats";
import QuickActions from "@/components/dashboard/QuickActions";
import Recommendations from "@/components/dashboard/Recommendations";
import InsightEnginePanel from "@/components/intelligence/InsightEnginePanel";
import { localDayKey } from "@/lib/aha";
import { useAuth } from "@/lib/AuthContext";
import { btnPrimary } from "@/lib/ui";
import { ahaApi } from "@/services/ahaApi";
import { ahaDb } from "@/services/ahaDb";

export const Route = createFileRoute("/_authed/dashboard")({
  component: DashboardPage,
});

const SUITE_LINKS = [
  { to: "/knowledge-map", label: "Neural Map", desc: "Zoomable universe & AI gap discovery", icon: Network },
  { to: "/cognitive-twin", label: "Cognitive Twin", desc: "Evidence-based thinking profile", icon: Cpu },
  { to: "/tutor", label: "Live AI Tutor", desc: "8 modes + understanding detection", icon: Mic },
  { to: "/lab", label: "Learning Lab", desc: "Diagrams, handwriting & study kits", icon: FlaskConical },
  { to: "/exam", label: "Exam Simulator", desc: "Timed exams & rubric intelligence", icon: ClipboardCheck },
  { to: "/arena", label: "Knowledge Arena", desc: "Boss battles & verified streaks", icon: Swords },
  { to: "/planner", label: "Study Planner", desc: "Dynamic adaptive exam schedule", icon: CalendarClock },
] as const;

function DashboardPage() {
  const { user } = useAuth();

  useEffect(() => {
    document.title = "Dashboard · AHA";
  }, []);

  const conceptsQ = useQuery({
    queryKey: ["concepts", "recent"],
    queryFn: () => ahaDb.listConcepts("updated_at", false, 100),
  });

  const sessionsQ = useQuery({
    queryKey: ["sessions", "recent"],
    queryFn: () => ahaDb.listSessions(30),
  });

  const recQ = useQuery({
    queryKey: ["recommendations"],
    queryFn: () => ahaApi.recommendNext(),
    staleTime: 5 * 60 * 1000,
    refetchOnWindowFocus: false,
    retry: 1,
  });

  const insightsQ = useQuery({
    queryKey: ["insights"],
    queryFn: () => ahaApi.getInsights(),
    staleTime: 60 * 1000,
    refetchOnWindowFocus: false,
    retry: 1,
  });

  const activityQ = useQuery({
    queryKey: ["activity", 14],
    queryFn: () => {
      const since = new Date();
      since.setHours(0, 0, 0, 0);
      since.setDate(since.getDate() - 13);
      return ahaDb.listSessionsSince(since.toISOString(), 200);
    },
  });

  const concepts = conceptsQ.data ?? [];
  const sessions = useMemo(() => sessionsQ.data ?? [], [sessionsQ.data]);

  const activity = useMemo<ActivityDay[]>(() => {
    const days: ActivityDay[] = [];
    for (let i = 13; i >= 0; i--) {
      const d = new Date();
      d.setHours(0, 0, 0, 0);
      d.setDate(d.getDate() - i);
      days.push({
        key: localDayKey(d),
        label: d.toLocaleDateString("en-US", { month: "short", day: "numeric" }),
        count: 0,
      });
    }
    const map = new Map(days.map((d) => [d.key, d]));
    const source = activityQ.data ?? sessions;
    source.forEach((s) => {
      if (!s.created_at) return;
      const when = new Date(s.created_at);
      if (Number.isNaN(when.getTime())) return;
      const hit = map.get(localDayKey(when));
      if (hit) hit.count += 1;
    });
    return days;
  }, [activityQ.data, sessions]);

  const name = user?.first_name || user?.full_name?.split(" ")[0] || "there";

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow={`Welcome back, ${name}`}
        title="Ready to understand something new?"
        description="Pick one concept you are unsure about. AHA diagnoses how you think, rebuilds mental models, and verifies transfer."
        actions={
          <Link to="/learn" search={{}} className={btnPrimary}>
            <Plus className="h-3.5 w-3.5" /> New session
          </Link>
        }
      />

      <OverviewStats
        concepts={concepts}
        sessions={sessions}
        activity={activity}
        loading={conceptsQ.isLoading || sessionsQ.isLoading}
      />

      {/* AHA Visual Lab Quick-Launch Showcase */}
      <section className="rounded-2xl border border-primary/25 bg-card p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <p className="font-mono text-[9.5px] uppercase tracking-[0.16em] text-primary">
              Visual-First Learning · Show First, Explain Second, Test Third
            </p>
            <p className="mt-0.5 text-[14px] font-medium">Jump straight into an interactive lab</p>
          </div>
          <div className="flex flex-wrap gap-1.5">
            <Link to="/visual-lab" search={{}} className="rounded-full border border-primary/35 bg-primary/10 px-3 py-1 text-[11.5px] font-medium text-primary hover:bg-primary hover:text-white">
              All 6 Labs →
            </Link>
            <Link to="/whiteboard" className="rounded-full border border-border px-3 py-1 text-[11.5px] text-muted-foreground hover:border-primary/40 hover:text-foreground">
              AI Whiteboard
            </Link>
          </div>
        </div>
        <div className="mt-3 flex gap-2 overflow-x-auto pb-1 no-scrollbar">
          {[
            { template: "photosynthesis", label: "Photosynthesis Plant", subj: "Biology" },
            { template: "human_heart", label: "Animated Human Heart", subj: "Biology" },
            { template: "newtons_laws", label: "Newton's Laws & Gravity", subj: "Physics" },
            { template: "electric_circuits", label: "Circuit Workbench", subj: "Physics" },
            { template: "quadratic_explorer", label: "Quadratic Parabola Lab", subj: "Math" },
            { template: "chemical_bonding", label: "Chemical Bonding", subj: "Chemistry" },
            { template: "solar_system", label: "3D Solar System", subj: "Astronomy" },
            { template: "sorting_algorithms", label: "Sorting Visualizer", subj: "CS" },
          ].map((demo) => (
            <Link
              key={demo.template}
              to="/visual-lab"
              search={{ template: demo.template }}
              className="shrink-0 rounded-xl border border-border bg-background/60 px-3 py-2 transition-colors hover:border-primary/50"
            >
              <span className="block font-mono text-[9px] uppercase tracking-[0.12em] text-primary">{demo.subj}</span>
              <span className="text-[12px] font-medium text-foreground">{demo.label}</span>
            </Link>
          ))}
        </div>
      </section>

      {/* AHA 2.0 Adaptive Intelligence Suite Strip */}
      <section className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-7">
        {SUITE_LINKS.map((item) => (
          <Link
            key={item.to}
            to={item.to as "/dashboard"}
            className="group rounded-2xl border border-border bg-card p-3.5 transition-colors hover:border-primary/45"
          >
            <item.icon className="h-4 w-4 text-primary" />
            <p className="mt-2.5 text-[12.5px] font-medium leading-tight group-hover:text-primary">
              {item.label}
            </p>
            <p className="mt-1 text-[10.5px] leading-snug text-muted-foreground">{item.desc}</p>
          </Link>
        ))}
      </section>

      {/* AHA Insight Engine */}
      <InsightEnginePanel
        insights={insightsQ.data?.insights ?? []}
        loading={insightsQ.isLoading}
        compact
      />

      <div className="grid gap-4 lg:grid-cols-[1.4fr_1fr]">
        <ContinueLearning
          sessions={sessions}
          concepts={concepts}
          loading={conceptsQ.isLoading || sessionsQ.isLoading}
        />
        <QuickActions />
      </div>

      <div className="grid gap-4 lg:grid-cols-[1.4fr_1fr]">
        <MapPreview concepts={concepts} loading={conceptsQ.isLoading} />
        <Recommendations query={recQ} />
      </div>

      <Link
        to="/understanding"
        className="group flex flex-col gap-3 rounded-2xl border border-border bg-card p-5 transition-colors hover:border-primary/40 sm:flex-row sm:items-center sm:justify-between"
      >
        <div className="flex items-start gap-3">
          <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl border border-border bg-secondary">
            <Brain className="h-4 w-4 text-primary" />
          </span>
          <div>
            <p className="text-[14px] font-medium">Understanding Engine &amp; Forgetting Radar 2.0</p>
            <p className="mt-1 max-w-xl text-[12px] leading-relaxed text-muted-foreground">
              Your misconception DNA, five genome dimensions, 14-day forgetting forecast, and daily memory
              missions.
            </p>
          </div>
        </div>
        <span className="inline-flex shrink-0 items-center gap-1.5 text-[12.5px] font-medium text-primary">
          Open <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
        </span>
      </Link>

      <ActivityList sessions={sessions} loading={sessionsQ.isLoading} />

      <div className="rounded-2xl border border-border bg-card p-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-[14px] font-medium">Not sure what to study?</p>
            <p className="mt-1 text-[12.5px] text-muted-foreground">
              Upload your class notes, diagrams, or handwritten sheets in AHA Learning Lab or start diagnostics
              directly.
            </p>
          </div>
          <Link
            to="/learn"
            search={{ upload: "notes" }}
            className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full border border-border bg-secondary/50 px-4 text-[12.5px] font-medium transition-colors hover:border-primary/40 hover:bg-secondary"
          >
            Upload notes <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </div>
    </div>
  );
}
