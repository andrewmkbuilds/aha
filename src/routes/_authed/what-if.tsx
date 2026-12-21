import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Link, createFileRoute } from "@tanstack/react-router";
import { AlertCircle, ArrowRight, GitBranch, Info, Loader2, Sparkles } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import PageHeader from "@/components/app/PageHeader";
import { btnPrimary } from "@/lib/ui";
import { ahaApi } from "@/services/ahaApi";
import { ahaDb } from "@/services/ahaDb";
import type { WhatIfScenario } from "@/types/database";

export const Route = createFileRoute("/_authed/what-if")({
  component: WhatIfSimulatorPage,
});

const PRESET_SCENARIOS = [
  "What if I studied Mathematics for 20 minutes every day for the next two weeks?",
  "What if I revised my weakest chapter tomorrow instead of next week?",
  "What if I have only three days before my Physics examination?",
  "What if I completely forgot my highest-risk Biology topic before finals?",
  "What should I study first this week to improve my understanding the fastest?",
];

function WhatIfSimulatorPage() {
  const queryClient = useQueryClient();

  useEffect(() => {
    document.title = "What-If Simulator · AHA";
  }, []);

  const scenariosQ = useQuery({
    queryKey: ["what-if-scenarios"],
    queryFn: () => ahaDb.listWhatIfs(15),
  });

  const [prompt, setPrompt] = useState("");
  const [selected, setSelected] = useState<WhatIfScenario | null>(null);

  const scenarios = useMemo(() => scenariosQ.data ?? [], [scenariosQ.data]);

  useEffect(() => {
    if (!selected && scenarios.length > 0) {
      setSelected(scenarios[0]);
    }
  }, [scenarios, selected]);

  const runM = useMutation({
    mutationFn: (scenarioPrompt: string) => ahaApi.runWhatIf({ scenarioPrompt }),
    onSuccess: ({ scenario }) => {
      setSelected(scenario);
      setPrompt("");
      void queryClient.invalidateQueries({ queryKey: ["what-if-scenarios"] });
    },
  });

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="AHA What-If Learning Simulator"
        title="Simulate study decisions before you commit your time"
        description="Explore hypothetical study plans grounded in your recorded mastery, forgetting risks, and open misconceptions — with explicit assumptions and uncertainty ranges."
      />

      <div className="flex items-start gap-2.5 rounded-2xl border border-border bg-secondary/40 px-4 py-3 text-[12px] text-muted-foreground">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
        <p>
          <strong className="font-medium text-foreground">Planning scenarios, not guaranteed predictions:</strong>{" "}
          Simulations illustrate plausible tradeoffs based on your current AHA history and explicit assumptions.
        </p>
      </div>

      {/* Scenario Composer */}
      <section className="rounded-2xl border border-border bg-card p-5">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (prompt.trim().length < 8 || runM.isPending) return;
            runM.mutate(prompt.trim());
          }}
          className="flex flex-col gap-3 sm:flex-row"
        >
          <input
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            placeholder="Ask a what-if question (e.g. What if I only have 3 days before my exam?)"
            maxLength={500}
            className="h-11 flex-1 rounded-xl border border-border bg-background px-4 text-[13px] outline-none focus:border-primary"
          />
          <button
            type="submit"
            disabled={prompt.trim().length < 8 || runM.isPending}
            className={`${btnPrimary} h-11 px-5`}
          >
            {runM.isPending ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Sparkles className="h-3.5 w-3.5" />}
            Simulate scenario
          </button>
        </form>

        <div className="mt-3 flex flex-wrap gap-1.5">
          {PRESET_SCENARIOS.map((s) => (
            <button
              key={s}
              type="button"
              disabled={runM.isPending}
              onClick={() => runM.mutate(s)}
              className="rounded-full border border-border px-3 py-1 text-[11px] text-muted-foreground transition-colors hover:border-primary/40 hover:text-foreground"
            >
              {s}
            </button>
          ))}
        </div>

        {runM.isError && (
          <p
            role="alert"
            className="mt-3 flex items-center gap-2 rounded-xl border border-destructive/30 bg-destructive/5 px-3 py-2 text-[12px] text-destructive"
          >
            <AlertCircle className="h-3.5 w-3.5 shrink-0" />
            {runM.error instanceof Error ? runM.error.message : "Could not run simulation."}
          </p>
        )}
      </section>

      <div className="grid gap-4 lg:grid-cols-[260px_1fr]">
        {/* History Rail */}
        <aside className="rounded-2xl border border-border bg-card p-4">
          <p className="font-mono text-[9.5px] uppercase tracking-[0.14em] text-muted-foreground">
            Saved scenarios ({scenarios.length})
          </p>
          <div className="mt-3 space-y-1.5">
            {scenarios.length === 0 ? (
              <p className="text-[12px] text-muted-foreground">
                Pick a preset above or type your own scenario to compare study paths.
              </p>
            ) : (
              scenarios.map((sc) => (
                <button
                  key={sc.id}
                  type="button"
                  onClick={() => setSelected(sc)}
                  className={`w-full rounded-xl border p-3 text-left transition-colors ${
                    selected?.id === sc.id
                      ? "border-primary bg-primary/10"
                      : "border-border hover:border-primary/40"
                  }`}
                >
                  <p className="line-clamp-2 text-[12px] font-medium">{sc.scenario_prompt}</p>
                  <p className="mt-1 font-mono text-[9.5px] uppercase text-muted-foreground">
                    confidence: {sc.confidence_level}
                  </p>
                </button>
              ))
            )}
          </div>
        </aside>

        {/* Active Simulation Output */}
        <section className="rounded-2xl border border-border bg-card p-5 sm:p-6">
          {!selected ? (
            <div className="py-12 text-center">
              <GitBranch className="mx-auto h-6 w-6 text-muted-foreground" />
              <p className="mt-2.5 text-[14px] font-medium">Explore your first learning scenario</p>
              <p className="mt-1 text-[12px] text-muted-foreground">
                AHA compares your current mastery and forgetting baseline against hypothetical schedules.
              </p>
            </div>
          ) : (
            <div className="space-y-5">
              <div className="flex flex-wrap items-start justify-between gap-3 border-b border-border pb-4">
                <div>
                  <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-primary">Scenario</p>
                  <h2 className="mt-1 text-[17px] font-medium leading-snug">{selected.scenario_prompt}</h2>
                  <p className="mt-2 text-[13px] leading-relaxed text-muted-foreground">
                    {selected.scenario_summary}
                  </p>
                </div>
                <span className="shrink-0 rounded-full border border-border px-3 py-1 font-mono text-[10px] uppercase text-muted-foreground">
                  Confidence: {selected.confidence_level}
                </span>
              </div>

              {/* Possible Outcomes */}
              <div>
                <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-muted-foreground">
                  Possible outcomes (baseline vs illustrative range)
                </p>
                <div className="mt-2.5 grid gap-3 md:grid-cols-2">
                  {selected.outcomes.map((o, i) => (
                    <div key={i} className="rounded-xl border border-border bg-background/60 p-4">
                      <p className="text-[13px] font-medium">{o.label}</p>
                      <p className="mt-0.5 text-[11px] text-muted-foreground">{o.metric}</p>
                      <div className="mt-2.5 flex items-center gap-2 text-[12px]">
                        <span className="rounded-md bg-secondary px-2 py-0.5 text-muted-foreground">{o.baseline}</span>
                        <ArrowRight className="h-3 w-3 text-primary" />
                        <span className="rounded-md bg-primary/12 px-2 py-0.5 font-medium text-primary">
                          {o.projected}
                        </span>
                      </div>
                      <p className="mt-2 text-[11.5px] leading-relaxed text-muted-foreground">{o.rationale}</p>
                    </div>
                  ))}
                </div>
              </div>

              {/* Explicit Assumptions & Recommended Actions */}
              <div className="grid gap-4 md:grid-cols-2">
                <div className="rounded-xl border border-border p-4">
                  <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-muted-foreground">
                    Explicit assumptions
                  </p>
                  <ul className="mt-2.5 space-y-1.5 text-[12px] text-muted-foreground">
                    {selected.assumptions.map((a, i) => (
                      <li key={i}>• {a}</li>
                    ))}
                  </ul>
                </div>

                <div className="rounded-xl border border-primary/25 bg-primary/[0.04] p-4">
                  <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-primary">
                    Recommended actions
                  </p>
                  <div className="mt-2.5 space-y-2.5">
                    {selected.recommended_actions.map((act, i) => (
                      <div key={i} className="text-[12px]">
                        <p className="font-medium text-foreground">{act.title}</p>
                        <p className="text-muted-foreground">{act.detail}</p>
                        <Link
                          to={(act.route || "/learn") as "/learn"}
                          search={act.concept ? { subject: act.subject, concept: act.concept } : {}}
                          className="mt-1 inline-flex items-center gap-1 text-[11px] font-medium text-primary hover:underline"
                        >
                          Take action <ArrowRight className="h-3 w-3" />
                        </Link>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Uncertainty Disclosure */}
              <p className="rounded-xl border border-border bg-secondary/40 px-3.5 py-2.5 text-[11.5px] text-muted-foreground">
                <strong className="text-foreground">Confidence &amp; uncertainty:</strong> {selected.uncertainty_note}
              </p>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
