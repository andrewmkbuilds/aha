import { useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { ArrowLeft, MessageSquare, TrendingUp } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import PageHeader from "@/components/app/PageHeader";
import ExplainAttempts from "@/components/explain/ExplainAttempts";
import ExplainComposer from "@/components/explain/ExplainComposer";
import ExplainResult from "@/components/explain/ExplainResult";
import ExplainSetup from "@/components/explain/ExplainSetup";
import { btnGhost } from "@/lib/ui";
import { ahaApi } from "@/services/ahaApi";
import { ahaDb } from "@/services/ahaDb";
import type { ExplainMode, ExplanationAttempt } from "@/types/database";

export interface ExplainSearch {
  subject?: string;
  concept?: string;
}

export const Route = createFileRoute("/_authed/explain")({
  validateSearch: (search: Record<string, unknown>): ExplainSearch => ({
    subject: typeof search.subject === "string" ? search.subject : undefined,
    concept: typeof search.concept === "string" ? search.concept : undefined,
  }),
  component: ExplainPage,
});

function ExplainPage() {
  const search = Route.useSearch();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const [subject, setSubject] = useState(search.subject || "");
  const [concept, setConcept] = useState(search.concept || "");
  const [result, setResult] = useState<ExplanationAttempt | null>(null);
  const [viewing, setViewing] = useState<ExplanationAttempt | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [resetKey, setResetKey] = useState(0);

  useEffect(() => {
    document.title = "Explain It Back 2.0 · AHA";
  }, []);

  useEffect(() => {
    if (search.concept && search.concept !== concept) {
      setConcept(search.concept);
      setSubject(search.subject || "");
      setResult(null);
      setViewing(null);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search.concept, search.subject]);

  const conceptsQ = useQuery({
    queryKey: ["concepts", "explain-picker"],
    queryFn: () => ahaDb.listConcepts("updated_at", false, 30),
  });

  const allAttemptsQ = useQuery({
    queryKey: ["explanations", "all-timeline"],
    queryFn: () => ahaDb.listExplanationAttempts(undefined, 25),
  });

  const attemptsQ = useQuery({
    queryKey: ["explanations", concept],
    enabled: Boolean(concept),
    queryFn: () => ahaDb.listExplanationAttempts(concept, 20),
  });

  const attempts = attemptsQ.data ?? [];

  const timelineData = useMemo(() => {
    return [...(allAttemptsQ.data ?? [])]
      .sort((a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime())
      .map((a, idx) => ({
        label: `#${idx + 1} ${a.concept.slice(0, 12)}`,
        overall: Math.round(a.overall),
        reasoning: Math.round(a.reasoning),
        accuracy: Math.round(a.accuracy),
      }));
  }, [allAttemptsQ.data]);

  function start({ subject: nextSubject, concept: nextConcept }: { subject: string; concept: string }) {
    setSubject(nextSubject);
    setConcept(nextConcept);
    setResult(null);
    setViewing(null);
    setError("");
    setResetKey((k) => k + 1);
    void navigate({ to: "/explain", search: { subject: nextSubject, concept: nextConcept } });
  }

  async function submit(text: string, mode: ExplainMode) {
    setBusy(true);
    setError("");
    try {
      const res = await ahaApi.evaluateExplanationAttempt({
        subject: subject || "General",
        concept,
        mode,
        response: text,
      });
      setResult(res.attempt);
      setViewing(null);
      await Promise.all([attemptsQ.refetch(), allAttemptsQ.refetch()]);
      void queryClient.invalidateQueries({ queryKey: ["intelligence"] });
    } catch (e) {
      setError(e instanceof Error ? e.message : "AHA could not evaluate that explanation.");
    } finally {
      setBusy(false);
    }
  }

  const shown = viewing || result;

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Explain It Back 2.0"
        title={concept || "Explain a concept in your own words"}
        description={
          concept
            ? "Choose written, voice-recorded, step-by-step, or diagram-based explanation. AHA rewards genuine understanding, never raw length."
            : "Explain a concept via text, voice, step-by-step reasoning, or diagram walkthrough and track how your clarity evolves."
        }
        actions={
          concept ? (
            <button
              type="button"
              onClick={() => {
                setConcept("");
                setSubject("");
                setResult(null);
                setViewing(null);
                void navigate({ to: "/explain", search: {} });
              }}
              className={`${btnGhost} h-10`}
            >
              <ArrowLeft className="h-3.5 w-3.5" /> Change concept
            </button>
          ) : null
        }
      />

      {!concept ? (
        <div className="space-y-5">
          <div className="grid gap-4 lg:grid-cols-[1.2fr_1fr] lg:items-start">
            <ExplainSetup
              initialSubject={search.subject}
              initialConcept={search.concept}
              concepts={conceptsQ.data}
              onStart={start}
            />
            <div className="rounded-2xl border border-border bg-card p-5">
              <p className="flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.16em] text-muted-foreground">
                <MessageSquare className="h-3 w-3 text-primary" /> 6 dimensions AHA evaluates
              </p>
              <ul className="mt-4 space-y-2.5">
                {[
                  { t: "Conceptual accuracy", d: "Whether the core mechanism you describe is actually correct." },
                  { t: "Logical reasoning", d: "Whether you explain why it works, not just what happens." },
                  { t: "Application", d: "Whether you ground it in a concrete example or worked step." },
                  { t: "Completeness", d: "Whether critical moving parts are covered without omissions." },
                  { t: "Clarity", d: "Whether a classmate could follow without guessing." },
                  { t: "Unsupported assumptions", d: "Exact flawed claims quoted directly back to you." },
                ].map((item, i) => (
                  <li key={item.t} className="flex gap-3">
                    <span className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full bg-secondary font-mono text-[9px] text-muted-foreground">
                      {i + 1}
                    </span>
                    <div>
                      <p className="text-[12.5px] font-medium">{item.t}</p>
                      <p className="mt-0.5 text-[11.5px] leading-relaxed text-muted-foreground">{item.d}</p>
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          {/* Explanation Quality Timeline */}
          {timelineData.length >= 2 && (
            <section className="rounded-2xl border border-border bg-card p-5 sm:p-6">
              <p className="flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.16em] text-primary">
                <TrendingUp className="h-3 w-3" /> Explanation Quality Timeline
              </p>
              <p className="mt-1 text-[12px] text-muted-foreground">
                How your explanation scores have evolved across your recorded attempts.
              </p>
              <div className="mt-4 h-[210px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={timelineData} margin={{ top: 8, right: 12, left: -12, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" opacity={0.5} />
                    <XAxis dataKey="label" tick={{ fontSize: 10.5, fill: "hsl(var(--muted-foreground))" }} />
                    <YAxis domain={[0, 100]} tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))" }} />
                    <Tooltip
                      contentStyle={{
                        background: "hsl(var(--card))",
                        border: "1px solid hsl(var(--border))",
                        borderRadius: 12,
                        fontSize: 11.5,
                      }}
                    />
                    <Line type="monotone" dataKey="overall" name="Overall" stroke="#8B5CF6" strokeWidth={2.4} dot={{ r: 3.5 }} />
                    <Line type="monotone" dataKey="reasoning" name="Reasoning" stroke="#22D3EE" strokeWidth={1.8} dot={{ r: 2.5 }} />
                    <Line type="monotone" dataKey="accuracy" name="Accuracy" stroke="#10B981" strokeWidth={1.8} dot={{ r: 2.5 }} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </section>
          )}
        </div>
      ) : shown ? (
        <>
          <ExplainResult
            attempt={shown}
            onRetry={() => {
              setResult(null);
              setViewing(null);
              setResetKey((k) => k + 1);
            }}
          />
          <ExplainAttempts attempts={attempts} activeId={shown.id} onView={setViewing} />
        </>
      ) : (
        <div className="grid gap-4 lg:grid-cols-[1.5fr_1fr] lg:items-start">
          <ExplainComposer
            key={resetKey}
            concept={concept}
            attemptNumber={attempts.length + 1}
            onSubmit={(text, mode) => void submit(text, mode)}
            busy={busy}
            error={error}
          />
          <ExplainAttempts attempts={attempts} onView={setViewing} />
        </div>
      )}
    </div>
  );
}
