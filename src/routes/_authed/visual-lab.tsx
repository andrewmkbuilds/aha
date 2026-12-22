import { Link, createFileRoute } from "@tanstack/react-router";
import { ArrowRight, Boxes, Compass, Loader2, Sparkles } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import PageHeader from "@/components/app/PageHeader";
import DragDropBuilder from "@/components/visual/DragDropBuilder";
import VisualLessonRenderer from "@/components/visual/VisualLessonRenderer";
import { useAuth } from "@/lib/AuthContext";
import { btnGhost, btnPrimary } from "@/lib/ui";
import {
  FLAGSHIP_DEMO_IDS,
  LAB_CATEGORIES,
  VISUAL_CATALOG,
  getVisualSpecByTemplate,
  matchVisualTemplate,
  normalizeVisualSpec,
  type VisualLabCategory,
  type VisualLessonSpec,
  type VisualTemplateId,
} from "@/lib/visualEngine";
import { ahaApi } from "@/services/ahaApi";

export interface VisualLabSearch {
  lab?: string;
  template?: string;
  mode?: string;
}

export const Route = createFileRoute("/_authed/visual-lab")({
  validateSearch: (search: Record<string, unknown>): VisualLabSearch => ({
    lab: typeof search.lab === "string" ? search.lab : undefined,
    template: typeof search.template === "string" ? search.template : undefined,
    mode: typeof search.mode === "string" ? search.mode : undefined,
  }),
  component: VisualLabPage,
});

function VisualLabPage() {
  const search = Route.useSearch();
  const { isDemo } = useAuth();

  useEffect(() => {
    document.title = "AHA Visual Lab · Interactive Simulations";
  }, []);

  const initialSpec = useMemo(() => {
    if (search.template) return getVisualSpecByTemplate(search.template as VisualTemplateId);
    return getVisualSpecByTemplate("photosynthesis");
  }, [search.template]);

  const [section, setSection] = useState<"sims" | "build">(search.mode === "build" ? "build" : "sims");
  const [category, setCategory] = useState<VisualLabCategory>(
    (search.lab as VisualLabCategory) || initialSpec.category,
  );
  const [activeSpec, setActiveSpec] = useState<VisualLessonSpec>(initialSpec);
  const [customTopic, setCustomTopic] = useState("");
  const [genBusy, setGenBusy] = useState(false);
  const [genError, setGenError] = useState("");

  const catSpecs = useMemo(() => VISUAL_CATALOG.filter((v) => v.category === category), [category]);
  const flagshipSpecs = useMemo(
    () => FLAGSHIP_DEMO_IDS.map((id) => getVisualSpecByTemplate(id)),
    [],
  );

  function selectSpec(spec: VisualLessonSpec) {
    setSection("sims");
    setCategory(spec.category);
    setActiveSpec(spec);
    setGenError("");
  }

  async function generateCustomVisual() {
    const q = customTopic.trim();
    if (!q || genBusy) return;
    setGenError("");
    const localMatch = matchVisualTemplate(undefined, q);
    if (isDemo && localMatch) {
      selectSpec(localMatch);
      return;
    }
    setGenBusy(true);
    try {
      const res = await ahaApi.generateVisualLesson({
        subject: LAB_CATEGORIES.find((c) => c.id === category)?.subject || "Science",
        concept: q,
      });
      const validated = normalizeVisualSpec(res.spec, res.spec?.subject || "Science", q);
      setSection("sims");
      setCategory(validated.category);
      setActiveSpec(validated);
    } catch (e) {
      if (localMatch) {
        selectSpec(localMatch);
      } else {
        setGenError(e instanceof Error ? e.message : "Could not generate visual lesson.");
      }
    } finally {
      setGenBusy(false);
    }
  }

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="AHA Visual Lab · Experience First"
        title="Interact with concepts — don't just read about them"
        description="Real physics, chemistry, biology, math, 3D astronomy, and algorithm laboratories. Manipulate variables, watch immediate cause-and-effect, and test understanding."
        actions={
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setSection("sims")}
              className={section === "sims" ? `${btnPrimary} h-9` : `${btnGhost} h-9`}
            >
              <Sparkles className="h-3.5 w-3.5" /> Interactive Labs
            </button>
            <button
              type="button"
              onClick={() => setSection("build")}
              className={section === "build" ? `${btnPrimary} h-9` : `${btnGhost} h-9`}
            >
              <Boxes className="h-3.5 w-3.5" /> Drag, Drop &amp; Build
            </button>
            <Link
              to="/explore"
              search={{ template: activeSpec.templateId }}
              className={`${btnGhost} h-9`}
            >
              <Compass className="h-3.5 w-3.5" /> 6-Stage Explorer
            </Link>
          </div>
        }
      />

      {/* 8 Flagship Interactive Showcase Strip (works without API key!) */}
      <section className="rounded-2xl border border-primary/25 bg-card p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-primary">
            8 Flagship Interactive Demonstrations · Instant Zero-Key Access
          </p>
          <span className="font-mono text-[10px] text-muted-foreground">
            Show first · Explain second · Test third
          </span>
        </div>
        <div className="mt-2.5 flex gap-2 overflow-x-auto pb-1 no-scrollbar">
          {flagshipSpecs.map((spec) => {
            const active = section === "sims" && activeSpec.templateId === spec.templateId;
            return (
              <button
                key={spec.id}
                type="button"
                onClick={() => selectSpec(spec)}
                className={`shrink-0 rounded-xl border px-3 py-2 text-left transition-all ${
                  active
                    ? "border-primary bg-primary/15 text-foreground"
                    : "border-border bg-background/60 text-muted-foreground hover:border-primary/45 hover:text-foreground"
                }`}
              >
                <span className="block font-mono text-[9px] uppercase tracking-[0.12em] text-primary">
                  {spec.subject}
                </span>
                <span className="text-[12px] font-medium">{spec.concept}</span>
              </button>
            );
          })}
        </div>
      </section>

      {section === "build" ? (
        <DragDropBuilder initialCategory={category} />
      ) : (
        <div className="space-y-4">
          {/* 6 Subject Laboratory Tabs + AI Topic Generator */}
          <div className="grid gap-3 lg:grid-cols-[1.6fr_1fr]">
            <div className="flex flex-wrap gap-1.5">
              {LAB_CATEGORIES.map((lab) => {
                const active = category === lab.id;
                return (
                  <button
                    key={lab.id}
                    type="button"
                    onClick={() => {
                      setCategory(lab.id);
                      const first = VISUAL_CATALOG.find((v) => v.category === lab.id);
                      if (first) setActiveSpec(first);
                    }}
                    className={`rounded-xl border px-3 py-2 text-left transition-colors ${
                      active
                        ? "border-primary bg-primary/15 text-foreground"
                        : "border-border bg-card text-muted-foreground hover:text-foreground"
                    }`}
                  >
                    <p className="text-[12px] font-medium">{lab.label}</p>
                    <p className="hidden text-[10px] text-muted-foreground sm:block">{lab.tagline}</p>
                  </button>
                );
              })}
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                void generateCustomVisual();
              }}
              className="flex flex-col justify-center rounded-2xl border border-border bg-card p-3"
            >
              <label className="font-mono text-[9.5px] uppercase tracking-[0.14em] text-muted-foreground">
                Visualize any concept ({isDemo ? "Demo Matcher" : "Live AI Engine"})
              </label>
              <div className="mt-1.5 flex gap-2">
                <input
                  value={customTopic}
                  onChange={(e) => setCustomTopic(e.target.value)}
                  placeholder="e.g. Electric motor, DNA, Snell's law..."
                  className="h-9 min-w-0 flex-1 rounded-xl border border-border bg-background px-3 text-[12.5px]"
                />
                <button type="submit" disabled={genBusy || !customTopic.trim()} className={`${btnPrimary} h-9 px-3.5`}>
                  {genBusy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Sparkles className="h-3.5 w-3.5" />}
                  Go
                </button>
              </div>
              {genError && <p className="mt-1 text-[11px] text-rose-500">{genError}</p>}
            </form>
          </div>

          {/* Experiments in current lab */}
          <div className="flex flex-wrap gap-1.5">
            {catSpecs.map((spec) => (
              <button
                key={spec.id}
                type="button"
                onClick={() => setActiveSpec(spec)}
                className={`rounded-full border px-3 py-1 text-[11.5px] transition-colors ${
                  activeSpec.id === spec.id
                    ? "border-primary bg-primary text-white font-medium"
                    : "border-border bg-card text-muted-foreground hover:text-foreground"
                }`}
              >
                {spec.title}
              </button>
            ))}
          </div>

          {/* Main Interactive Lab Stage */}
          <div className="grid gap-4 lg:grid-cols-[1.65fr_1fr]">
            <section className="rounded-2xl border border-border bg-card p-4 sm:p-5 space-y-3">
              <div>
                <h2 className="text-[17px] font-medium leading-[1.25] tracking-[-0.02em] sm:text-[19px]">
                  {activeSpec.title}
                </h2>
                <p className="mt-0.5 text-[12.5px] text-muted-foreground">{activeSpec.oneLineHook}</p>
              </div>
              <VisualLessonRenderer key={activeSpec.id} spec={activeSpec} showMiniCheck />
            </section>

            {/* Concise Contextual Sidebar (Text Reduction Rule: short bullets only!) */}
            <aside className="space-y-4">
              <section className="rounded-2xl border border-border bg-card p-4 space-y-2.5">
                <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-primary">
                  Try these guided experiments
                </p>
                <ul className="space-y-2 text-[12px] text-muted-foreground">
                  {activeSpec.guidedPrompts.map((p, i) => (
                    <li key={i} className="rounded-xl border border-border bg-background/60 px-3 py-2 text-foreground">
                      <span className="mr-1.5 font-mono text-[10px] text-primary">0{i + 1}</span>
                      {p}
                    </li>
                  ))}
                </ul>
              </section>

              <section className="rounded-2xl border border-border bg-card p-4 space-y-2">
                <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-muted-foreground">
                  Key visual parts
                </p>
                <div className="space-y-2">
                  {activeSpec.hotspots.map((h) => (
                    <div key={h.id} className="rounded-xl border border-border bg-background/60 p-2.5">
                      <p className="text-[12px] font-medium text-foreground">{h.label}</p>
                      <p className="mt-0.5 text-[11.5px] text-muted-foreground">{h.shortNote}</p>
                    </div>
                  ))}
                </div>
              </section>

              <section className="rounded-2xl border border-primary/25 bg-primary/[0.05] p-4 space-y-2.5">
                <p className="text-[13px] font-medium text-foreground">Take this concept further</p>
                <div className="flex flex-col gap-2">
                  <Link
                    to="/explore"
                    search={{ template: activeSpec.templateId }}
                    className={`${btnPrimary} h-9 justify-center text-[12px]`}
                  >
                    Launch 6-Stage Visual Path <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                  <Link
                    to="/tutor"
                    search={{ subject: activeSpec.subject, concept: activeSpec.concept }}
                    className={`${btnGhost} h-9 justify-center text-[12px]`}
                  >
                    Ask Visual AI Tutor about this
                  </Link>
                </div>
              </section>
            </aside>
          </div>
        </div>
      )}
    </div>
  );
}
