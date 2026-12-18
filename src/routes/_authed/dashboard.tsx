import { useQuery } from "@tanstack/react-query";
import { Link, createFileRoute } from "@tanstack/react-router";
import { ArrowRight, Brain, Plus } from "lucide-react";
import { useEffect, useMemo } from "react";
import PageHeader from "@/components/app/PageHeader";
import ActivityList from "@/components/dashboard/ActivityList";
import ContinueLearning from "@/components/dashboard/ContinueLearning";
import MapPreview from "@/components/dashboard/MapPreview";
import OverviewStats, { type ActivityDay } from "@/components/dashboard/OverviewStats";
import QuickActions from "@/components/dashboard/QuickActions";
import Recommendations from "@/components/dashboard/Recommendations";
import { useAuth } from "@/lib/AuthContext";
import { btnPrimary } from "@/lib/ui";
import { ahaApi } from "@/services/ahaApi";
import { ahaDb } from "@/services/ahaDb";

function localDayKey(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export const Route = createFileRoute("/_authed/dashboard")({
  component: DashboardPage,
});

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
        description="Pick one concept you are unsure about. AHA will diagnose it, rebuild it and then test whether it stuck."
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
            <p className="text-[14px] font-medium">Understanding engine</p>
            <p className="mt-1 max-w-xl text-[12px] leading-relaxed text-muted-foreground">
              Your misconception DNA, the five dimensions behind your performance, and what is likely to fade
              next.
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
              Upload your class notes and AHA will build diagnostics from them.
            </p>
          </div>
          <Link
            to="/learn"
            search={{ upload: "1" }}
            className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full border border-border bg-secondary/50 px-4 text-[12.5px] font-medium transition-colors hover:border-primary/40 hover:bg-secondary"
          >
            Upload notes <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </div>
    </div>
  );
}
