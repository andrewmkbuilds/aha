import { useQuery } from "@tanstack/react-query";
import { Link, createFileRoute } from "@tanstack/react-router";
import { AlertCircle, ArrowRight, Brain, RefreshCw, Repeat, RotateCcw, Sparkles } from "lucide-react";
import { useEffect } from "react";
import EmptyState from "@/components/app/EmptyState";
import PageHeader from "@/components/app/PageHeader";
import StartConceptButton from "@/components/learn/StartConceptButton";
import { masteryMeta, relativeDate } from "@/lib/aha";
import { btnGhost } from "@/lib/ui";
import { ahaApi } from "@/services/ahaApi";
import { ahaDb } from "@/services/ahaDb";

export const Route = createFileRoute("/_authed/revision")({
  component: RevisionPage,
});

function RevisionPage() {
  useEffect(() => {
    document.title = "Revision centre · AHA";
  }, []);

  const planQ = useQuery({
    queryKey: ["revision-plan"],
    queryFn: () => ahaApi.buildRevisionPlan(),
    staleTime: 5 * 60 * 1000,
    refetchOnWindowFocus: false,
    retry: 1,
  });

  const conceptsQ = useQuery({
    queryKey: ["concepts", "mastery-asc"],
    queryFn: () => ahaDb.listConcepts("mastery_score", true, 100),
  });

  const mistakesQ = useQuery({
    queryKey: ["mistakes"],
    queryFn: () => ahaDb.listIncorrectQuestions(20),
  });

  const concepts = conceptsQ.data ?? [];
  const mistakes = mistakesQ.data ?? [];
  const weak = concepts
    .filter((c) => ["needs_improvement", "learning"].includes(c.mastery_status))
    .sort((a, b) => (a.mastery_score || 0) - (b.mastery_score || 0));

  const top = planQ.data?.items?.[0];

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Revision centre"
        title="Revise what is actually weak"
        description="AHA orders revision by open misconceptions, low mastery and time since you last reviewed it."
        actions={
          top ? (
            <StartConceptButton subject={top.subject} concept={top.concept} label="Quick revision" />
          ) : null
        }
      />

      <div className="grid gap-4 lg:grid-cols-[1.3fr_1fr] lg:items-start">
        <section className="rounded-2xl border border-border bg-card p-5">
          <div className="flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-[14.5px] font-medium">
              <Sparkles className="h-3.5 w-3.5 text-primary" /> Your revision plan
            </h2>
            {planQ.isFetching && (
              <span className="font-mono text-[9px] uppercase tracking-[0.14em] text-muted-foreground">
                building
              </span>
            )}
          </div>

          {planQ.isLoading ? (
            <div className="mt-4 space-y-2">
              {[0, 1, 2].map((i) => (
                <div key={i} className="h-[70px] skeleton rounded-xl bg-secondary" />
              ))}
            </div>
          ) : planQ.isError ? (
            <div className="mt-4 rounded-xl border border-destructive/30 bg-destructive/5 p-3.5">
              <p className="flex items-center gap-2 text-[12.5px] text-destructive">
                <AlertCircle className="h-3.5 w-3.5" /> AHA could not build a plan just now.
              </p>
              {planQ.error instanceof Error && (
                <p className="mt-1.5 text-[11.5px] leading-relaxed text-muted-foreground">
                  {planQ.error.message}
                </p>
              )}
              <button
                type="button"
                onClick={() => void planQ.refetch()}
                className={`${btnGhost} mt-3 h-8 text-[11.5px]`}
              >
                <RefreshCw className="h-3 w-3" /> Try again
              </button>
            </div>
          ) : planQ.data?.empty || !planQ.data?.items?.length ? (
            <div className="mt-4">
              <EmptyState
                icon={Repeat}
                title="Nothing to revise yet"
                body="Once you have studied a concept, AHA will queue it here when it needs revisiting."
                action={
                  <Link
                    to="/learn"
                    search={{}}
                    className="inline-flex h-9 items-center gap-1.5 rounded-full bg-primary px-4 text-[12.5px] font-medium text-white"
                  >
                    Start learning <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                }
              />
            </div>
          ) : (
            <>
              {planQ.data.summary && (
                <p className="mt-2 text-[12.5px] leading-relaxed text-muted-foreground">
                  {planQ.data.summary}
                </p>
              )}
              <div className="mt-4 space-y-2">
                {planQ.data.items.map((item) => (
                  <div
                    key={`${item.subject}-${item.concept}`}
                    className="rounded-xl border border-border p-3.5"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="truncate text-[13px] font-medium">{item.concept}</p>
                        <p className="mt-0.5 text-[10.5px] text-muted-foreground">{item.subject}</p>
                      </div>
                      <span className="shrink-0 rounded-full border border-primary/25 bg-primary/8 px-2 py-0.5 font-mono text-[9px] uppercase tracking-[0.1em] text-primary">
                        priority {item.priority}
                      </span>
                    </div>
                    <p className="mt-2 text-[12px] leading-relaxed text-muted-foreground">{item.reason}</p>
                    <div className="mt-2.5">
                      <StartConceptButton
                        subject={item.subject}
                        concept={item.concept}
                        label="Revise this"
                        className="inline-flex h-8 items-center gap-1.5 rounded-full border border-border bg-card px-3 text-[11.5px] font-medium transition-colors hover:border-primary/40"
                      />
                    </div>
                  </div>
                ))}
              </div>
            </>
          )}
        </section>

        <div className="space-y-4">
          <section className="rounded-2xl border border-border bg-card p-5">
            <h2 className="flex items-center gap-2 text-[14.5px] font-medium">
              <RotateCcw className="h-3.5 w-3.5 text-primary" /> Review previous mistakes
            </h2>
            {mistakesQ.isLoading ? (
              <div className="mt-3 h-16 skeleton rounded-xl bg-secondary" />
            ) : mistakes.length === 0 ? (
              <p className="mt-3 text-[12px] leading-relaxed text-muted-foreground">
                No wrong answers recorded. They will appear here the moment you miss one.
              </p>
            ) : (
              <div className="mt-3 space-y-2">
                {mistakes.slice(0, 5).map((m) => (
                  <div key={m.id} className="rounded-xl border border-border p-3">
                    <p className="line-clamp-2 text-[12px] leading-relaxed">{m.prompt}</p>
                    <div className="mt-2 flex items-center justify-between gap-2">
                      <span className="truncate text-[10.5px] text-muted-foreground">{m.concept}</span>
                      <Link
                        to="/learn"
                        search={{ session: m.session_id }}
                        className="shrink-0 text-[10.5px] font-medium text-primary hover:underline"
                      >
                        Open session
                      </Link>
                    </div>
                    {m.feedback && (
                      <p className="mt-1.5 text-[10.5px] leading-relaxed text-muted-foreground">
                        {m.feedback}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            )}
          </section>

          <section className="rounded-2xl border border-border bg-card p-5">
            <h2 className="flex items-center gap-2 text-[14.5px] font-medium">
              <Brain className="h-3.5 w-3.5 text-primary" /> Practice weak concepts
            </h2>
            {conceptsQ.isLoading ? (
              <div className="mt-3 h-16 skeleton rounded-xl bg-secondary" />
            ) : weak.length === 0 ? (
              <p className="mt-3 text-[12px] leading-relaxed text-muted-foreground">
                Nothing flagged as weak right now.
              </p>
            ) : (
              <div className="mt-3 space-y-1.5">
                {weak.slice(0, 6).map((c) => (
                  <div key={c.id} className="flex items-center justify-between gap-2 rounded-lg px-1 py-1.5">
                    <span className="flex min-w-0 items-center gap-2">
                      <span
                        className="h-1.5 w-1.5 shrink-0 rounded-full"
                        style={{ background: masteryMeta(c.mastery_status).hex }}
                      />
                      <span className="min-w-0">
                        <span className="block truncate text-[12px]">{c.name}</span>
                        <span className="block text-[10px] text-muted-foreground">
                          {Math.round(c.mastery_score || 0)}% · {relativeDate(c.last_reviewed)}
                        </span>
                      </span>
                    </span>
                    <StartConceptButton
                      subject={c.subject}
                      concept={c.name}
                      label="Practise"
                      className="inline-flex h-7 shrink-0 items-center rounded-full border border-border px-2.5 text-[10.5px] transition-colors hover:border-primary/40"
                    />
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
