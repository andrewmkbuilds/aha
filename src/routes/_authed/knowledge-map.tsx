import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Link, createFileRoute } from "@tanstack/react-router";
import { AlertCircle, AlertTriangle, ArrowRight, Loader2, Network, Plus, Sparkles, X } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import EmptyState from "@/components/app/EmptyState";
import PageHeader from "@/components/app/PageHeader";
import ConceptDetail from "@/components/map/ConceptDetail";
import ConceptGraph, { type GraphPatternSummary } from "@/components/map/ConceptGraph";
import NeuralUniverse from "@/components/map/NeuralUniverse";
import SubjectRail from "@/components/map/SubjectRail";
import TopicGroup from "@/components/map/TopicGroup";
import { masteryMeta } from "@/lib/aha";
import { btnGhost, btnPrimary } from "@/lib/ui";
import { ahaApi } from "@/services/ahaApi";
import { ahaDb } from "@/services/ahaDb";
import type { Concept, KnowledgeGap } from "@/types/database";

export const Route = createFileRoute("/_authed/knowledge-map")({
  component: KnowledgeMapPage,
});

const FILTERS = [
  { key: "all" as const, label: "All" },
  { key: "weak" as const, label: "Weak & Gaps" },
  { key: "mastered" as const, label: "Mastered" },
];

type MapFilter = (typeof FILTERS)[number]["key"];
type MapView = "universe" | "graph" | "topics";

interface SubjectBucket {
  name: string;
  total: number;
  mastery: number;
  topics: Array<{ name: string; items: Concept[] }>;
}

function KnowledgeMapPage() {
  const queryClient = useQueryClient();

  useEffect(() => {
    document.title = "Neural Map · AHA";
  }, []);

  const conceptsQ = useQuery({
    queryKey: ["concepts", "mastery-desc"],
    queryFn: () => ahaDb.listConcepts("mastery_score", false, 200),
  });

  const patternsQ = useQuery({
    queryKey: ["patterns"],
    queryFn: async (): Promise<GraphPatternSummary[]> => {
      const rows = await ahaDb.listPatterns(100);
      return rows.map((p) => ({
        id: p.id,
        name: p.name,
        concept: p.concept,
        status: p.status,
        frequency: p.frequency,
      }));
    },
  });

  const intelQ = useQuery({
    queryKey: ["intelligence"],
    queryFn: () => ahaApi.getIntelligence(),
    staleTime: 60 * 1000,
    refetchOnWindowFocus: false,
  });

  const gapsQ = useQuery({
    queryKey: ["knowledge-gaps"],
    queryFn: () => ahaDb.listKnowledgeGaps(),
  });

  const discoverM = useMutation({
    mutationFn: () => ahaApi.discoverKnowledgeGaps(),
    onSuccess: (res) => {
      queryClient.setQueryData(["knowledge-gaps"], res.gaps);
    },
  });

  const concepts = useMemo(() => conceptsQ.data ?? [], [conceptsQ.data]);
  const patterns = patternsQ.data ?? [];
  const forgetting = intelQ.data?.forgetting ?? [];
  const gaps = useMemo(() => gapsQ.data ?? [], [gapsQ.data]);

  const [activeSubject, setActiveSubject] = useState<string | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [selectedGap, setSelectedGap] = useState<KnowledgeGap | null>(null);
  const [filter, setFilter] = useState<MapFilter>("all");
  const [view, setView] = useState<MapView>("universe");

  const subjects = useMemo<SubjectBucket[]>(() => {
    const map = new Map<
      string,
      { name: string; topics: Map<string, Concept[]>; total: number; score: number }
    >();
    concepts.forEach((c) => {
      const name = c.subject || "General";
      const existing = map.get(name) ?? { name, topics: new Map<string, Concept[]>(), total: 0, score: 0 };
      existing.total += 1;
      existing.score += c.mastery_score || 0;
      const topic = c.topic || "General";
      const topicList = existing.topics.get(topic) ?? [];
      topicList.push(c);
      existing.topics.set(topic, topicList);
      map.set(name, existing);
    });
    return [...map.values()]
      .map((s) => ({
        name: s.name,
        total: s.total,
        mastery: Math.round(s.score / Math.max(1, s.total)),
        topics: [...s.topics.entries()].map(([name, items]) => ({
          name,
          items: [...items].sort((a, b) => (b.mastery_score || 0) - (a.mastery_score || 0)),
        })),
      }))
      .sort((a, b) => b.total - a.total);
  }, [concepts]);

  useEffect(() => {
    if (!activeSubject && subjects.length) {
      setActiveSubject(subjects[0].name);
    }
  }, [subjects, activeSubject]);

  const active = subjects.find((s) => s.name === activeSubject) ?? null;
  const selected = concepts.find((c) => c.id === selectedId) ?? null;

  const filteredAllConcepts = useMemo(() => {
    return concepts.filter((c) => {
      if (filter === "weak") return ["needs_improvement", "learning", "not_started"].includes(c.mastery_status);
      if (filter === "mastered") return c.mastery_status === "mastered";
      return true;
    });
  }, [concepts, filter]);

  const visibleTopics = useMemo(() => {
    if (!active) return [];
    return active.topics
      .map((t) => ({
        name: t.name,
        items: t.items.filter((c) => {
          if (filter === "weak") return ["needs_improvement", "learning", "not_started"].includes(c.mastery_status);
          if (filter === "mastered") return c.mastery_status === "mastered";
          return true;
        }),
      }))
      .filter((t) => t.items.length > 0);
  }, [active, filter]);

  const conceptSessionsQ = useQuery({
    queryKey: ["concept-sessions", selected?.id],
    enabled: Boolean(selected),
    queryFn: () => ahaDb.listConceptSessions(selected!.subject, selected!.name, 20),
  });

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="AHA Neural Map"
        title="Your interactive knowledge universe"
        description="Explore subject clusters, cross-subject bridges, prerequisite chains, forgetting risk, and AI-discovered hidden knowledge gaps grounded in your actual learning history."
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => discoverM.mutate()}
              disabled={discoverM.isPending || concepts.length === 0}
              className={btnGhost}
            >
              {discoverM.isPending ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Sparkles className="h-3.5 w-3.5 text-primary" />
              )}
              Discover hidden gaps
            </button>
            <Link to="/learn" search={{}} className={btnPrimary}>
              <Plus className="h-3.5 w-3.5" /> New concept
            </Link>
          </div>
        }
      />

      {discoverM.isError && (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-xl border border-destructive/30 bg-destructive/5 px-4 py-3 text-[12.5px] text-destructive"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{discoverM.error instanceof Error ? discoverM.error.message : "Could not discover knowledge gaps."}</span>
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1.5">
            {(
              [
                { key: "universe", label: "Neural Universe" },
                { key: "graph", label: "Subject Graph" },
                { key: "topics", label: "Topics List" },
              ] as const
            ).map((v) => (
              <button
                key={v.key}
                type="button"
                onClick={() => setView(v.key)}
                className={`rounded-full border px-3 py-1.5 text-[11.5px] transition-colors ${
                  view === v.key
                    ? "border-primary bg-primary/10 font-medium text-foreground"
                    : "border-border text-muted-foreground hover:border-primary/40"
                }`}
              >
                {v.label}
              </button>
            ))}
          </div>
          <div className="flex items-center gap-1.5 border-l border-border pl-3">
            {FILTERS.map((f) => (
              <button
                key={f.key}
                type="button"
                onClick={() => setFilter(f.key)}
                className={`rounded-full border px-3 py-1.5 text-[11.5px] transition-colors ${
                  filter === f.key
                    ? "border-primary bg-primary/10 font-medium"
                    : "border-border text-muted-foreground hover:border-primary/40"
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {conceptsQ.isLoading ? (
        <div className="h-[460px] skeleton rounded-2xl border border-border bg-card" />
      ) : concepts.length === 0 ? (
        <EmptyState
          icon={Network}
          title="Your Neural Map starts with one concept"
          body="Finish a learning session and the concept appears here with its mastery ring, prerequisites, forgetting status, and hidden gap analysis."
          action={
            <Link to="/learn" search={{}} className={btnPrimary}>
              Start learning <Plus className="h-3.5 w-3.5" />
            </Link>
          }
        />
      ) : view === "universe" ? (
        <div className="grid gap-4 xl:grid-cols-[1fr_340px]">
          <div className="min-w-0 rounded-2xl border border-border bg-card p-5">
            <NeuralUniverse
              concepts={filteredAllConcepts}
              patterns={patterns}
              forgetting={forgetting}
              gaps={filter === "mastered" ? [] : gaps}
              selectedId={selectedGap ? `gap-${selectedGap.id}` : selectedId}
              onSelectConcept={(c) => {
                setSelectedGap(null);
                setSelectedId(c.id);
              }}
              onSelectGap={(g) => {
                setSelectedId(null);
                setSelectedGap(g);
              }}
            />
          </div>

          <div>
            {selectedGap ? (
              <aside className="rounded-2xl border border-amber-500/35 bg-card p-5">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/15 px-2 py-0.5 font-mono text-[9px] uppercase tracking-[0.12em] text-amber-600 dark:text-amber-400">
                      <AlertTriangle className="h-2.5 w-2.5" /> AI-Discovered Gap · {selectedGap.confidence}
                    </span>
                    <h3 className="mt-2 text-[16px] font-medium">{selectedGap.concept}</h3>
                    <p className="text-[11.5px] text-muted-foreground">{selectedGap.subject}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setSelectedGap(null)}
                    aria-label="Close gap panel"
                    className="grid h-7 w-7 place-items-center rounded-lg text-muted-foreground hover:bg-secondary"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>

                <p className="mt-3 text-[12.5px] leading-relaxed text-muted-foreground">
                  {selectedGap.why_identified}
                </p>

                <div className="mt-4 border-t border-border pt-3">
                  <p className="font-mono text-[9.5px] uppercase tracking-[0.14em] text-muted-foreground">
                    Supporting evidence
                  </p>
                  <ul className="mt-2 space-y-1.5 text-[11.5px] text-muted-foreground">
                    {selectedGap.evidence.map((ev, i) => (
                      <li key={i} className="flex items-start gap-2">
                        <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-amber-500" />
                        <span>{ev}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                {selectedGap.weak_prerequisites.length > 0 && (
                  <div className="mt-4 border-t border-border pt-3">
                    <p className="font-mono text-[9.5px] uppercase tracking-[0.14em] text-muted-foreground">
                      Weak prerequisites
                    </p>
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {selectedGap.weak_prerequisites.map((p) => (
                        <span key={p} className="rounded-full border border-border px-2.5 py-0.5 text-[11px]">
                          {p}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                <div className="mt-5 flex flex-col gap-2">
                  <Link
                    to="/learn"
                    search={{ subject: selectedGap.subject, concept: selectedGap.concept }}
                    className={`${btnPrimary} w-full justify-center`}
                  >
                    Close this gap <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              </aside>
            ) : (
              <ConceptDetail
                concept={selected}
                sessions={conceptSessionsQ.data ?? []}
                sessionsLoading={conceptSessionsQ.isLoading}
                allConcepts={concepts}
                patterns={patterns.filter(
                  (p) => (p.concept || "").toLowerCase() === (selected?.name || "").toLowerCase(),
                )}
                onClose={() => setSelectedId(null)}
                onSelectConcept={(c) => {
                  setSelectedGap(null);
                  setActiveSubject(c.subject);
                  setSelectedId(c.id);
                }}
              />
            )}
          </div>
        </div>
      ) : (
        <div className="grid gap-4 lg:grid-cols-[190px_1fr] xl:grid-cols-[190px_1fr_330px]">
          <SubjectRail subjects={subjects} active={activeSubject} onSelect={setActiveSubject} />

          <div className="min-w-0 rounded-2xl border border-border bg-card p-5">
            {active ? (
              <>
                <div className="flex items-start justify-between gap-3 border-b border-border pb-4">
                  <div className="min-w-0">
                    <h2 className="truncate text-[17px] font-medium tracking-[-0.02em]">{active.name}</h2>
                    <p className="mt-1 text-[11.5px] text-muted-foreground">
                      {active.total} concept{active.total === 1 ? "" : "s"} · {active.topics.length} topic
                      {active.topics.length === 1 ? "" : "s"}
                    </p>
                  </div>
                  <div className="shrink-0 text-right">
                    <p
                      className="text-[17px] font-medium tnum"
                      style={{
                        color: masteryMeta(
                          active.mastery >= 80
                            ? "mastered"
                            : active.mastery >= 40
                              ? "learning"
                              : "needs_improvement",
                        ).hex,
                      }}
                    >
                      {active.mastery}%
                    </p>
                    <p className="text-[10px] text-muted-foreground">subject mastery</p>
                  </div>
                </div>

                <div className="mt-4">
                  {visibleTopics.length === 0 ? (
                    <p className="py-6 text-center text-[12.5px] text-muted-foreground">
                      No concepts match this filter in {active.name}.
                    </p>
                  ) : view === "graph" ? (
                    <ConceptGraph
                      concepts={visibleTopics.flatMap((t) => t.items)}
                      patterns={patterns}
                      selectedId={selectedId}
                      onSelect={(c) => {
                        setSelectedGap(null);
                        setSelectedId(c.id);
                      }}
                    />
                  ) : (
                    <div className="space-y-5">
                      {visibleTopics.map((t) => (
                        <TopicGroup
                          key={t.name}
                          topic={t.name}
                          concepts={t.items}
                          selectedId={selectedId}
                          onSelect={(c) => {
                            setSelectedGap(null);
                            setSelectedId(c.id);
                          }}
                        />
                      ))}
                    </div>
                  )}
                </div>
              </>
            ) : (
              <p className="py-10 text-center text-[12.5px] text-muted-foreground">
                Select a subject to explore it.
              </p>
            )}
          </div>

          <div className="lg:col-span-2 xl:col-span-1">
            <ConceptDetail
              concept={selected}
              sessions={conceptSessionsQ.data ?? []}
              sessionsLoading={conceptSessionsQ.isLoading}
              allConcepts={concepts}
              patterns={patterns.filter(
                (p) => (p.concept || "").toLowerCase() === (selected?.name || "").toLowerCase(),
              )}
              onClose={() => setSelectedId(null)}
              onSelectConcept={(c) => {
                setSelectedGap(null);
                setActiveSubject(c.subject);
                setSelectedId(c.id);
              }}
            />
          </div>
        </div>
      )}

      {/* AI Knowledge Gap Discovery Cards */}
      {concepts.length > 0 && (
        <section className="rounded-2xl border border-border bg-card p-5 sm:p-6">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.16em] text-amber-600 dark:text-amber-400">
                <Sparkles className="h-3 w-3" /> AI Knowledge Gap Discovery
              </p>
              <h2 className="mt-1 text-[15.5px] font-medium">
                Hidden bottlenecks inferred from prerequisite & misconception evidence
              </h2>
              <p className="mt-1 max-w-2xl text-[12px] text-muted-foreground">
                AHA analyzes your prior answers, explanations, and prerequisite links to flag concepts you have
                not mastered yet that are likely to break — never inventing gaps without evidence.
              </p>
            </div>
            <button
              type="button"
              onClick={() => discoverM.mutate()}
              disabled={discoverM.isPending}
              className={btnGhost}
            >
              {discoverM.isPending ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : "Re-scan gaps"}
            </button>
          </div>

          {gaps.length === 0 ? (
            <div className="mt-4 rounded-xl border border-dashed border-border p-6 text-center text-[12.5px] text-muted-foreground">
              No hidden knowledge gaps currently flagged. Click <strong className="text-foreground">Discover hidden gaps</strong>{" "}
              to analyze your prerequisite and misconception history.
            </div>
          ) : (
            <div className="mt-4 grid gap-3 md:grid-cols-2 lg:grid-cols-3">
              {gaps.map((g) => (
                <div
                  key={g.id}
                  className="flex flex-col justify-between rounded-xl border border-border bg-background/60 p-4"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-[9.5px] uppercase tracking-[0.12em] text-muted-foreground">
                        {g.subject}
                      </span>
                      <span
                        className={`rounded-full px-2 py-0.5 font-mono text-[9px] uppercase ${
                          g.severity === "high"
                            ? "bg-rose-500/15 text-rose-600 dark:text-rose-400"
                            : "bg-amber-500/15 text-amber-600 dark:text-amber-400"
                        }`}
                      >
                        {g.severity} · {g.confidence}
                      </span>
                    </div>
                    <h3 className="mt-2 text-[14px] font-medium">{g.concept}</h3>
                    <p className="mt-1.5 text-[12px] leading-relaxed text-muted-foreground">{g.why_identified}</p>
                    <ul className="mt-2.5 space-y-1 border-t border-border/70 pt-2 text-[11px] text-muted-foreground">
                      {g.evidence.slice(0, 2).map((ev, i) => (
                        <li key={i}>• {ev}</li>
                      ))}
                    </ul>
                  </div>
                  <div className="mt-3.5 flex items-center justify-between gap-2 border-t border-border/70 pt-3">
                    <button
                      type="button"
                      onClick={() => {
                        setView("universe");
                        setSelectedId(null);
                        setSelectedGap(g);
                      }}
                      className="text-[11.5px] text-muted-foreground hover:text-foreground"
                    >
                      Inspect on map
                    </button>
                    <Link
                      to="/learn"
                      search={{ subject: g.subject, concept: g.concept }}
                      className="inline-flex items-center gap-1 text-[11.5px] font-medium text-primary hover:underline"
                    >
                      Study concept <ArrowRight className="h-3 w-3" />
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      )}
    </div>
  );
}
