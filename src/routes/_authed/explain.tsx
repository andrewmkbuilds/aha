import { useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { ArrowLeft, MessageSquare } from "lucide-react";
import { useEffect, useState } from "react";
import PageHeader from "@/components/app/PageHeader";
import ExplainAttempts from "@/components/explain/ExplainAttempts";
import ExplainComposer from "@/components/explain/ExplainComposer";
import ExplainResult from "@/components/explain/ExplainResult";
import ExplainSetup from "@/components/explain/ExplainSetup";
import { btnGhost } from "@/lib/ui";
import { ahaApi } from "@/services/ahaApi";
import { ahaDb } from "@/services/ahaDb";
import type { ExplanationAttempt } from "@/types/database";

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
    document.title = "Explain it back · AHA";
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

  const attemptsQ = useQuery({
    queryKey: ["explanations", concept],
    enabled: Boolean(concept),
    queryFn: () => ahaDb.listExplanationAttempts(concept, 20),
  });

  const attempts = attemptsQ.data ?? [];

  function start({ subject: nextSubject, concept: nextConcept }: { subject: string; concept: string }) {
    setSubject(nextSubject);
    setConcept(nextConcept);
    setResult(null);
    setViewing(null);
    setError("");
    setResetKey((k) => k + 1);
    void navigate({ to: "/explain", search: { subject: nextSubject, concept: nextConcept } });
  }

  async function submit(text: string) {
    setBusy(true);
    setError("");
    try {
      const res = await ahaApi.evaluateExplanationAttempt({
        subject: subject || "General",
        concept,
        response: text,
      });
      setResult(res.attempt);
      setViewing(null);
      await attemptsQ.refetch();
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
        eyebrow="Explain it back"
        title={concept || "Explain a concept"}
        description={
          concept
            ? "Write it as you would say it. AHA scores only what is on the page."
            : "Pick a concept and explain it in your own words. This is the hardest test of understanding AHA offers."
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
        <div className="grid gap-4 lg:grid-cols-[1.2fr_1fr] lg:items-start">
          <ExplainSetup
            initialSubject={search.subject}
            initialConcept={search.concept}
            concepts={conceptsQ.data}
            onStart={start}
          />
          <div className="rounded-2xl border border-border bg-card p-5">
            <p className="flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.16em] text-muted-foreground">
              <MessageSquare className="h-3 w-3 text-primary" /> What AHA looks for
            </p>
            <ul className="mt-4 space-y-3">
              {[
                { t: "Conceptual accuracy", d: "Whether the idea you describe is actually correct." },
                { t: "Reasoning", d: "Whether you explain why it works, not just what to do." },
                { t: "Application", d: "Whether you can use it in a situation or worked step." },
                { t: "Clarity", d: "Whether a classmate could follow it without asking a question." },
                { t: "Assumptions", d: "Wrong claims you make along the way, quoted back to you." },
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
            <p className="mt-5 border-t border-border pt-4 text-[11px] leading-relaxed text-muted-foreground">
              Every attempt is saved with its scores and feedback so you can see your explanations improve.
            </p>
          </div>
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
            onSubmit={(text) => void submit(text)}
            busy={busy}
            error={error}
          />
          <ExplainAttempts attempts={attempts} onView={setViewing} />
        </div>
      )}
    </div>
  );
}
