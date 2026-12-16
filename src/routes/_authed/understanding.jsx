import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { AlertCircle, ArrowRight, RefreshCw } from "lucide-react";
import { getIntelligence } from "@/lib/intelligence-fns";
import PageHeader from "@/components/app/PageHeader";
import GenomePanel from "@/components/understanding/GenomePanel";
import DnaPanel from "@/components/understanding/DnaPanel";
import ForgettingPanel from "@/components/understanding/ForgettingPanel";
import VerifiedMastery from "@/components/understanding/VerifiedMastery";
import ExplainHistory from "@/components/understanding/ExplainHistory";
import { btnGhost } from "@/lib/ui";

export const Route = createFileRoute("/_authed/understanding")({
  head: () => ({ meta: [{ title: "Understanding engine · AHA" }] }),
  component: UnderstandingPage,
});

const SECTIONS = [
  { id: "genome", label: "Genome" },
  { id: "dna", label: "Misconception DNA" },
  { id: "radar", label: "Forgetting radar" },
  { id: "verified", label: "Verified mastery" },
  { id: "explanations", label: "Explain it back" },
];

function Counter({ label, value, color, hint }) {
  return (
    <div className="rounded-2xl border border-border bg-card p-4">
      <p className="font-mono text-[9px] uppercase tracking-[0.14em] text-muted-foreground">{label}</p>
      <p className="mt-2 text-[24px] font-medium leading-none tracking-[-0.03em] tnum" style={{ color }}>
        {value}
      </p>
      <p className="mt-1.5 text-[10.5px] leading-snug text-muted-foreground">{hint}</p>
    </div>
  );
}

function UnderstandingPage() {
  const fetchIntelligence = useServerFn(getIntelligence);
  const query = useQuery({
    queryKey: ["intelligence"],
    queryFn: () => fetchIntelligence(),
    staleTime: 60 * 1000,
    refetchOnWindowFocus: false,
    retry: 1,
  });

  const data = query.data;

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Understanding engine"
        title="How you think, not just what you score"
        description="Your misconceptions, the dimensions behind your performance, and what is likely to fade next. Everything here is built from your own answers."
        actions={
          <Link
            to="/explain"
            className="inline-flex h-10 items-center gap-1.5 rounded-full bg-[#8B5CF6] px-4 text-[13px] font-semibold text-white transition-colors hover:bg-[#9F75FF]"
          >
            Explain it back <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        }
      />

      {query.isLoading ? (
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            {[0, 1, 2, 3].map((i) => (
              <div key={i} className="h-[96px] skeleton rounded-2xl border border-border bg-card" />
            ))}
          </div>
          <div className="h-[320px] skeleton rounded-2xl border border-border bg-card" />
          <div className="h-[240px] skeleton rounded-2xl border border-border bg-card" />
        </div>
      ) : query.isError ? (
        <div className="rounded-2xl border border-destructive/30 bg-destructive/5 p-8 text-center">
          <AlertCircle className="mx-auto h-5 w-5 text-destructive" />
          <p className="mt-3 text-[13.5px] font-medium">The understanding engine could not load</p>
          <p className="mx-auto mt-1.5 max-w-sm text-[12px] leading-relaxed text-muted-foreground">
            {query.error?.message || "Your records are safe. Try again in a moment."}
          </p>
          <button type="button" onClick={() => query.refetch()} className={`${btnGhost} mt-4`}>
            <RefreshCw className="h-3.5 w-3.5" /> Try again
          </button>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <Counter
              label="Verified mastery"
              value={data.counts.verified}
              color="#10B981"
              hint="Concepts proven by a transfer question"
            />
            <Counter
              label="Open patterns"
              value={data.counts.active + data.counts.recurring}
              color="#8B5CF6"
              hint={`${data.counts.recurring} recurring, ${data.counts.resolved} resolved`}
            />
            <Counter
              label="Needs attention"
              value={data.counts.atRisk}
              color="#F59E0B"
              hint="Concepts predicted to fade"
            />
            <Counter
              label="Explanations"
              value={data.counts.explanations}
              color="#22D3EE"
              hint="Times you explained a concept back"
            />
          </div>

          <nav className="flex gap-1.5 overflow-x-auto pb-1 no-scrollbar">
            {SECTIONS.map((s) => (
              <a
                key={s.id}
                href={`#${s.id}`}
                className="shrink-0 rounded-full border border-border px-3 py-1.5 text-[11.5px] text-muted-foreground transition-colors hover:border-[#8B5CF6]/40 hover:text-foreground"
              >
                {s.label}
              </a>
            ))}
          </nav>

          <GenomePanel genome={data.genome} history={data.history} />
          <DnaPanel patterns={data.patterns} counts={data.counts} />
          <ForgettingPanel items={data.forgetting} />
          <VerifiedMastery verified={data.verified} />
          <ExplainHistory attempts={data.explanations} />
        </>
      )}
    </div>
  );
}