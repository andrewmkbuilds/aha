import { useMemo } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { ArrowRight, Brain, Plus } from "lucide-react";
import { base44 } from "@/api/base44Client";
import { useAuth } from "@/lib/AuthContext";
import { profileOf } from "@/lib/aha";
import { recommendNext } from "@/lib/server-fns";
import PageHeader from "@/components/app/PageHeader";
import OverviewStats from "@/components/dashboard/OverviewStats";
import ContinueLearning from "@/components/dashboard/ContinueLearning";
import MapPreview from "@/components/dashboard/MapPreview";
import Recommendations from "@/components/dashboard/Recommendations";
import ActivityList from "@/components/dashboard/ActivityList";
import QuickActions from "@/components/dashboard/QuickActions";

export const Route = createFileRoute("/_authed/dashboard")({
  head: () => ({ meta: [{ title: "Dashboard · AHA" }] }),
  component: DashboardPage,
});

function DashboardPage() {
  const { user } = useAuth();
  const profile = profileOf(user);
  const rec = useServerFn(recommendNext);

  const conceptsQ = useQuery({
    queryKey: ["concepts"],
    queryFn: async () => {
      const page = await base44.entities.Concept.list({ sort: "-updated_date", limit: 100 });
      return page.items || [];
    },
  });

  const sessionsQ = useQuery({
    queryKey: ["sessions"],
    queryFn: async () => {
      const page = await base44.entities.LearningSession.list({ sort: "-created_date", limit: 30 });
      return page.items || [];
    },
  });

  const recQ = useQuery({
    queryKey: ["recommendations"],
    queryFn: () => rec(),
    staleTime: 5 * 60 * 1000,
    refetchOnWindowFocus: false,
    retry: 1,
  });

  const concepts = conceptsQ.data || [];
  const sessions = sessionsQ.data || [];

  // The 14-day chart needs every session in that window, not just the recent page.
  const activityQ = useQuery({
    queryKey: ["activity", 14],
    queryFn: async () => {
      const since = new Date();
      since.setHours(0, 0, 0, 0);
      since.setDate(since.getDate() - 13);
      const page = await base44.entities.LearningSession.filter(
        { created_date: { $gte: since.toISOString() } },
        { sort: "-created_date", limit: 200 },
      );
      return page.items || [];
    },
  });

  const activity = useMemo(() => {
    const days = [];
    for (let i = 13; i >= 0; i--) {
      const d = new Date();
      d.setHours(0, 0, 0, 0);
      d.setDate(d.getDate() - i);
      days.push({
        key: d.toISOString().slice(0, 10),
        label: d.toLocaleDateString("en-US", { month: "short", day: "numeric" }),
        count: 0,
      });
    }
    const map = new Map(days.map((d) => [d.key, d]));
    const source = activityQ.data || sessions;
    source.forEach((s) => {
      const hit = map.get((s.created_date || "").slice(0, 10));
      if (hit) hit.count += 1;
    });
    return days;
  }, [activityQ.data, sessions]);

  const name = profile.first_name || profile.full_name?.split(" ")[0] || "there";

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow={`Welcome back, ${name}`}
        title="Ready to understand something new?"
        description="Pick one concept you are unsure about. AHA will diagnose it, rebuild it and then test whether it stuck."
        actions={
          <Link
            to="/learn"
            className="inline-flex h-10 items-center gap-1.5 rounded-full bg-[#8B5CF6] px-4 text-[13px] font-semibold text-white transition-colors hover:bg-[#9F75FF]"
          >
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
        className="group flex flex-col gap-3 rounded-2xl border border-border bg-card p-5 transition-colors hover:border-[#8B5CF6]/40 sm:flex-row sm:items-center sm:justify-between"
      >
        <div className="flex items-start gap-3">
          <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl border border-border bg-secondary">
            <Brain className="h-4 w-4 text-[#8B5CF6]" />
          </span>
          <div>
            <p className="text-[14px] font-medium">Understanding engine</p>
            <p className="mt-1 max-w-xl text-[12px] leading-relaxed text-muted-foreground">
              Your misconception DNA, the five dimensions behind your performance, and what is likely to fade next.
            </p>
          </div>
        </div>
        <span className="inline-flex shrink-0 items-center gap-1.5 text-[12.5px] font-medium text-[#8B5CF6]">
          Open <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
        </span>
      </Link>

      <ActivityList sessions={sessions} loading={sessionsQ.isLoading} />

      <div className="rounded-2xl border border-border bg-gradient-to-r from-[#8B5CF6]/8 to-[#22D3EE]/8 p-5">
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
            className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full border border-border bg-card px-4 text-[12.5px] font-medium transition-colors hover:border-[#8B5CF6]/40"
          >
            Upload notes <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </div>
    </div>
  );
}