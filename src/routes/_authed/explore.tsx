import { Link, createFileRoute } from "@tanstack/react-router";
import { motion } from "framer-motion";
import { ArrowRight, CheckCircle2, Compass, Globe, Sparkles } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import PageHeader from "@/components/app/PageHeader";
import VisualLessonRenderer from "@/components/visual/VisualLessonRenderer";
import { btnGhost, btnPrimary } from "@/lib/ui";
import {
  VISUAL_CATALOG,
  buildVisualPath,
  getVisualSpecByTemplate,
  matchVisualTemplate,
  type VisualLessonSpec,
  type VisualTemplateId,
} from "@/lib/visualEngine";

export interface ExploreSearch {
  template?: string;
  subject?: string;
  concept?: string;
}

export const Route = createFileRoute("/_authed/explore")({
  validateSearch: (search: Record<string, unknown>): ExploreSearch => ({
    template: typeof search.template === "string" ? search.template : undefined,
    subject: typeof search.subject === "string" ? search.subject : undefined,
    concept: typeof search.concept === "string" ? search.concept : undefined,
  }),
  component: ConceptExplorerPage,
});

function ConceptExplorerPage() {
  const search = Route.useSearch();

  useEffect(() => {
    document.title = "Concept Explorer & Visual Path · AHA";
  }, []);

  const initialSpec = useMemo<VisualLessonSpec>(() => {
    if (search.template) return getVisualSpecByTemplate(search.template as VisualTemplateId);
    if (search.concept || search.subject) {
      return matchVisualTemplate(search.subject, search.concept) ?? getVisualSpecByTemplate("solar_system");
    }
    return getVisualSpecByTemplate("solar_system");
  }, [search.template, search.subject, search.concept]);

  const [spec, setSpec] = useState<VisualLessonSpec>(initialSpec);
  const [stageIdx, setStageIdx] = useState(0);
  const [completedStages, setCompletedStages] = useState<Set<number>>(() => new Set());
  const [activeHotspotIdx, setActiveHotspotIdx] = useState(0);

  useEffect(() => {
    setSpec(initialSpec);
    setStageIdx(0);
    setCompletedStages(new Set());
    setActiveHotspotIdx(0);
  }, [initialSpec]);

  const path = useMemo(() => buildVisualPath(spec), [spec]);
  const stage = path[stageIdx];

  function markAndAdvance() {
    setCompletedStages((prev) => {
      const next = new Set(prev);
      next.add(stageIdx);
      return next;
    });
    if (stageIdx < path.length - 1) setStageIdx(stageIdx + 1);
  }

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Interactive Concept Explorer · Visual Learning Path"
        title={spec.title}
        description="Experience a concept through 6 visual stages: Discover → Explore → Experiment → Understand → Apply → Master."
        actions={
          <Link to="/visual-lab" search={{ template: spec.templateId }} className={`${btnGhost} h-9`}>
            Open in Visual Lab
          </Link>
        }
      />

      {/* Concept Switcher Strip */}
      <div className="flex gap-1.5 overflow-x-auto pb-1 no-scrollbar">
        {VISUAL_CATALOG.map((item) => {
          const active = item.id === spec.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                setSpec(item);
                setStageIdx(0);
                setCompletedStages(new Set());
                setActiveHotspotIdx(0);
              }}
              className={`shrink-0 rounded-full border px-3 py-1 text-[11.5px] transition-colors ${
                active
                  ? "border-primary bg-primary text-white font-medium"
                  : "border-border bg-card text-muted-foreground hover:text-foreground"
              }`}
            >
              {item.concept}
            </button>
          );
        })}
      </div>

      {/* 6-Stage Adaptive Visual Learning Pathway */}
      <section className="rounded-2xl border border-border bg-card p-4">
        <div className="flex items-center justify-between gap-2">
          <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-primary">
            Visual Learning Pathway · {completedStages.size}/{path.length} stages completed
          </p>
          <span className="font-mono text-[10px] text-muted-foreground">{spec.subject}</span>
        </div>
        <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-6">
          {path.map((st, idx) => {
            const isCurrent = idx === stageIdx;
            const isDone = completedStages.has(idx);
            return (
              <button
                key={st.key}
                type="button"
                onClick={() => setStageIdx(idx)}
                className={`relative rounded-xl border p-2.5 text-left transition-all ${
                  isCurrent
                    ? "border-primary bg-primary/15 text-foreground"
                    : isDone
                      ? "border-emerald-500/35 bg-emerald-500/[0.06] text-foreground"
                      : "border-border bg-background/50 text-muted-foreground hover:border-primary/40"
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="font-mono text-[9.5px] uppercase text-primary">0{idx + 1}</span>
                  {isDone && <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" />}
                </div>
                <p className="mt-1 text-[12.5px] font-medium">{st.label}</p>
              </button>
            );
          })}
        </div>
      </section>

      {/* Main Split Stage: Visual First (Left) + Adaptive Stage Guide (Right) */}
      <div className="grid gap-4 lg:grid-cols-[1.65fr_1fr]">
        <section className="rounded-2xl border border-border bg-card p-4 sm:p-5">
          <VisualLessonRenderer
            key={spec.id}
            spec={spec}
            showMiniCheck={stage.key === "master"}
            onQuizAnswered={(ok) => {
              if (ok) {
                setCompletedStages((prev) => new Set(prev).add(5));
              }
            }}
          />
        </section>

        <motion.aside
          key={`${spec.id}-${stage.key}`}
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.18 }}
          className="flex flex-col justify-between rounded-2xl border border-primary/25 bg-card p-5 space-y-4"
        >
          <div className="space-y-3">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-primary/15 px-2.5 py-0.5 font-mono text-[10px] uppercase tracking-[0.12em] text-primary">
              <Compass className="h-3 w-3" /> Stage {stageIdx + 1} · {stage.label}
            </span>
            <h2 className="text-[17px] font-medium tracking-[-0.015em]">{stage.goal}</h2>
            <p className="rounded-xl border border-border bg-background/70 p-3 text-[12.5px] leading-relaxed text-foreground">
              {stage.prompt}
            </p>

            {/* Stage-specific interactive panel */}
            {stage.key === "explore" && spec.hotspots.length > 0 && (
              <div className="space-y-2">
                <div className="flex flex-wrap gap-1.5">
                  {spec.hotspots.map((h, i) => (
                    <button
                      key={h.id}
                      type="button"
                      onClick={() => setActiveHotspotIdx(i)}
                      className={`rounded-full border px-2.5 py-1 text-[11px] ${
                        activeHotspotIdx === i ? "border-primary bg-primary/15 font-medium text-primary" : "border-border text-muted-foreground"
                      }`}
                    >
                      {h.label}
                    </button>
                  ))}
                </div>
                <div className="rounded-xl border border-primary/25 bg-primary/[0.06] p-3 text-[12px] text-muted-foreground">
                  <strong className="text-foreground">{spec.hotspots[activeHotspotIdx]?.label}:</strong>{" "}
                  {spec.hotspots[activeHotspotIdx]?.shortNote}
                </div>
              </div>
            )}

            {stage.key === "experiment" && (
              <ul className="space-y-2 text-[12px]">
                {spec.guidedPrompts.map((p, i) => (
                  <li key={i} className="rounded-xl border border-border bg-background/60 p-2.5 text-muted-foreground">
                    <Sparkles className="mr-1 inline h-3.5 w-3.5 text-primary" /> {p}
                  </li>
                ))}
              </ul>
            )}

            {stage.key === "apply" && (
              <ul className="space-y-2 text-[12px]">
                {spec.realWorldApps.map((app, i) => (
                  <li key={i} className="rounded-xl border border-emerald-500/25 bg-emerald-500/[0.06] p-2.5 text-foreground">
                    <Globe className="mr-1.5 inline h-3.5 w-3.5 text-emerald-500" /> {app}
                  </li>
                ))}
              </ul>
            )}

            {stage.key === "master" && (
              <div className="space-y-2 text-[12px] text-muted-foreground">
                <p>Complete the Quick Visual Check under the simulation to lock in mastery, then verify full transfer:</p>
                <div className="flex flex-wrap gap-2">
                  <Link
                    to="/explain"
                    search={{ subject: spec.subject, concept: spec.concept }}
                    className={`${btnGhost} h-8 px-3 text-[11.5px]`}
                  >
                    Explain It Back
                  </Link>
                  <Link
                    to="/learn"
                    search={{ subject: spec.subject, concept: spec.concept }}
                    className={`${btnGhost} h-8 px-3 text-[11.5px]`}
                  >
                    Full 6-Stage Diagnosis
                  </Link>
                </div>
              </div>
            )}
          </div>

          <div className="flex items-center justify-between gap-2 border-t border-border pt-3">
            <button
              type="button"
              disabled={stageIdx === 0}
              onClick={() => setStageIdx((i) => Math.max(0, i - 1))}
              className={`${btnGhost} h-9 px-3 text-[12px]`}
            >
              Previous
            </button>
            <button type="button" onClick={markAndAdvance} className={`${btnPrimary} h-9 px-4 text-[12px]`}>
              {stageIdx < path.length - 1 ? (
                <>
                  Complete &amp; Next <ArrowRight className="h-3.5 w-3.5" />
                </>
              ) : (
                <>
                  Mark Path Complete <CheckCircle2 className="h-3.5 w-3.5" />
                </>
              )}
            </button>
          </div>
        </motion.aside>
      </div>
    </div>
  );
}
