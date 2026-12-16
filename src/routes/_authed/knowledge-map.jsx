import { useEffect, useMemo, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Network, Plus } from "lucide-react";
import { base44 } from "@/api/base44Client";
import PageHeader from "@/components/app/PageHeader";
import EmptyState from "@/components/app/EmptyState";
import SubjectRail from "@/components/map/SubjectRail";
import TopicGroup from "@/components/map/TopicGroup";
import ConceptGraph from "@/components/map/ConceptGraph";
import ConceptDetail from "@/components/map/ConceptDetail";
import { MASTERY, masteryMeta } from "@/lib/aha";

export const Route = createFileRoute("/_authed/knowledge-map")({
  head: () => ({ meta: [{ title: "Knowledge map · AHA" }] }),
  component: KnowledgeMapPage,
});

const FILTERS = [
  { key: "all", label: "All" },
  { key: "weak", label: "Weak" },
  { key: "mastered", label: "Mastered" },
];

function KnowledgeMapPage() {
  const conceptsQ = useQuery({
    queryKey: ["concepts"],
    queryFn: async () => {
      const page = await base44.entities.Concept.list({ sort: "-mastery_score", limit: 200 });
      return page.items || [];
    },
  });

  const concepts = conceptsQ.data || [];

  const patternsQ = useQuery({
    queryKey: ["patterns"],
    queryFn: async () => {
      const page = await base44.entities.MisconceptionPattern.list({ sort: "-frequency", limit: 100 });
      return (page.items || []).map((p) => ({
        id: p.id,
        name: p.name,
        concept: p.concept,
        status: p.status,
        frequency: p.frequency,
      }));
    },
  });
  const patterns = patternsQ.data || [];

  const [activeSubject, setActiveSubject] = useState(null);
  const [selectedId, setSelectedId] = useState(null);
  const [filter, setFilter] = useState("all");
  const [view, setView] = useState("graph");

  const subjects = useMemo(() => {
    const map = new Map();
    concepts.forEach((c) => {
      const name = c.subject || "General";
      if (!map.has(name)) map.set(name, { name, topics: new Map(), total: 0, score: 0 });
      const entry = map.get(name);
      entry.total += 1;
      entry.score += c.mastery_score || 0;
      const topic = c.topic || "General";
      if (!entry.topics.has(topic)) entry.topics.set(topic, []);
      entry.topics.get(topic).push(c);
    });
    return [...map.values()]
      .map((s) => ({
        name: s.name,
        total: s.total,
        mastery: Math.round(s.score / Math.max(1, s.total)),
        topics: [...s.topics.entries()].map(([name, items]) => ({
          name,
          items: items.sort((a, b) => (b.mastery_score || 0) - (a.mastery_score || 0)),
        })),
      }))
      .sort((a, b) => b.total - a.total);
  }, [concepts]);

  useEffect(() => {
    if (!activeSubject && subjects.length) setActiveSubject(subjects[0].name);
  }, [subjects, activeSubject]);

  const active = subjects.find((s) => s.name === activeSubject) || null;
  const selected = concepts.find((c) => c.id === selectedId) || null;

  const visibleTopics = useMemo(() => {
    if (!active) return [];
    return active.topics
      .map((t) => ({
        name: t.name,
        items: t.items.filter((c) => {
          if (filter === "weak") return ["needs_improvement", "learning"].includes(c.mastery_status);
          if (filter === "mastered") return c.mastery_status === "mastered";
          return true;
        }),
      }))
      .filter((t) => t.items.length);
  }, [active, filter]);

  // The panel's history has to match the attempt count on the concept, so it asks
  // for that concept's own sessions instead of filtering a page of recent ones.
  const conceptSessionsQ = useQuery({
    queryKey: ["concept-sessions", selected?.id],
    enabled: Boolean(selected),
    queryFn: async () => {
      const page = await base44.entities.LearningSession.filter(
        { subject: selected.subject, concept: selected.name },
        { sort: "-created_date", limit: 20 },
      );
      return page.items || [];
    },
  });

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Knowledge map"
        title="What you know, and what holds it up"
        description="Built from your own sessions. Every node carries its mastery, its prerequisites and the attempts behind it."
        actions={
          <Link
            to="/learn"
            search={{}}
            className="inline-flex h-10 items-center gap-1.5 rounded-full bg-[#8B5CF6] px-4 text-[13px] font-semibold text-white transition-colors hover:bg-[#9F75FF]"
          >
            <Plus className="h-3.5 w-3.5" /> New concept
          </Link>
        }
      />

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-1.5">
          {FILTERS.map((f) => (
            <button
              key={f.key}
              type="button"
              onClick={() => setFilter(f.key)}
              className={`rounded-full border px-3 py-1.5 text-[11.5px] transition-colors ${
                filter === f.key
                  ? "border-[#8B5CF6] bg-[#8B5CF6]/10 font-medium"
                  : "border-border text-muted-foreground hover:border-[#8B5CF6]/40"
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
        <div className="flex items-center gap-1.5 border-l border-border pl-3">
          {[
            { key: "graph", label: "Graph" },
            { key: "topics", label: "Topics" },
          ].map((v) => (
            <button
              key={v.key}
              type="button"
              onClick={() => setView(v.key)}
              className={`rounded-full border px-3 py-1.5 text-[11.5px] transition-colors ${
                view === v.key
                  ? "border-[#8B5CF6] bg-[#8B5CF6]/10 font-medium"
                  : "border-border text-muted-foreground hover:border-[#8B5CF6]/40"
              }`}
            >
              {v.label}
            </button>
          ))}
        </div>
        <div className="flex flex-wrap gap-x-4 gap-y-1.5">
          {Object.entries(MASTERY).map(([key, v]) => (
            <span key={key} className="inline-flex items-center gap-1.5 text-[10.5px] text-muted-foreground">
              <span className="h-1.5 w-1.5 rounded-full" style={{ background: v.hex }} />
              {v.label}
            </span>
          ))}
        </div>
      </div>

      {conceptsQ.isLoading ? (
        <div className="grid gap-4 lg:grid-cols-[190px_1fr] xl:grid-cols-[190px_1fr_330px]">
          <div className="h-64 skeleton rounded-2xl border border-border bg-card" />
          <div className="h-64 skeleton rounded-2xl border border-border bg-card" />
        </div>
      ) : concepts.length === 0 ? (
        <EmptyState
          icon={Network}
          title="Your map starts with one concept"
          body="Finish a learning session and the concept appears here with its mastery, prerequisites and history."
          action={
            <Link
              to="/learn"
              search={{}}
              className="inline-flex h-10 items-center gap-1.5 rounded-full bg-[#8B5CF6] px-4 text-[13px] font-semibold text-white"
            >
              Start learning <Plus className="h-3.5 w-3.5" />
            </Link>
          }
        />
      ) : (
        <div className="grid gap-4 lg:grid-cols-[190px_1fr] xl:grid-cols-[190px_1fr_330px]">
          <SubjectRail subjects={subjects} active={activeSubject} onSelect={setActiveSubject} />

          <div className="rounded-2xl border border-border bg-card p-5">
            {active ? (
              <>
                <div className="flex items-start justify-between gap-3 border-b border-border pb-4">
                  <div>
                    <h2 className="text-[17px] font-medium tracking-[-0.02em]">{active.name}</h2>
                    <p className="mt-1 text-[11.5px] text-muted-foreground">
                      {active.total} concept{active.total === 1 ? "" : "s"} · {active.topics.length} topic
                      {active.topics.length === 1 ? "" : "s"}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-[17px] font-medium tnum" style={{ color: masteryMeta(active.mastery >= 80 ? "mastered" : active.mastery >= 40 ? "learning" : "needs_improvement").hex }}>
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
                      onSelect={(c) => setSelectedId(c.id)}
                    />
                  ) : (
                    <div className="space-y-5">
                      {visibleTopics.map((t) => (
                        <TopicGroup
                          key={t.name}
                          topic={t.name}
                          concepts={t.items}
                          selectedId={selectedId}
                          onSelect={(c) => setSelectedId(c.id)}
                        />
                      ))}
                    </div>
                  )}
                </div>
              </>
            ) : (
              <p className="py-10 text-center text-[12.5px] text-muted-foreground">Select a subject to explore it.</p>
            )}
          </div>

          <div className="lg:col-span-2 xl:col-span-1">
            <ConceptDetail
              concept={selected}
              sessions={conceptSessionsQ.data || []}
              sessionsLoading={conceptSessionsQ.isLoading}
              allConcepts={concepts}
              patterns={patterns.filter(
                (p) => (p.concept || "").toLowerCase() === (selected?.name || "").toLowerCase(),
              )}
              onClose={() => setSelectedId(null)}
              onSelectConcept={(c) => {
                setActiveSubject(c.subject);
                setSelectedId(c.id);
              }}
            />
          </div>
        </div>
      )}
    </div>
  );
}