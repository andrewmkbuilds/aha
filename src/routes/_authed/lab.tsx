import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Link, createFileRoute } from "@tanstack/react-router";
import {
  AlertCircle,
  AlertTriangle,
  ArrowRight,
  BookOpen,
  FileText,
  FlaskConical,
  Image as ImageIcon,
  Layers,
  Loader2,
  PenTool,
  Search,
  Sparkles,
  Upload,
} from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import PageHeader from "@/components/app/PageHeader";
import { SUBJECTS } from "@/lib/aha";
import { useAuth } from "@/lib/AuthContext";
import { btnGhost, btnPrimary } from "@/lib/ui";
import { ahaApi } from "@/services/ahaApi";
import { ahaDb } from "@/services/ahaDb";
import type { UploadedMaterial } from "@/types/database";

export const Route = createFileRoute("/_authed/lab")({
  component: MultimodalLabPage,
});

type LabTab = "overview" | "diagram" | "handwritten" | "kit" | "qa";

function MultimodalLabPage() {
  const { user, isDemo } = useAuth();
  const queryClient = useQueryClient();
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    document.title = "Multimodal Learning Lab · AHA";
  }, []);

  const materialsQ = useQuery({
    queryKey: ["materials"],
    queryFn: () => ahaDb.listMaterials(30),
  });

  const materials = useMemo(() => materialsQ.data ?? [], [materialsQ.data]);
  const [selectedId, setSelectedId] = useState<string>("");
  const [uploadSubject, setUploadSubject] = useState<string>(SUBJECTS[0]);
  const [uploadStage, setUploadStage] = useState<"" | "uploading" | "extracting">("");
  const [uploadError, setUploadError] = useState("");
  const [tab, setTab] = useState<LabTab>("overview");
  const [flippedCards, setFlippedCards] = useState<Record<number, boolean>>({});
  const [qaInput, setQaInput] = useState("");
  const [qaHistory, setQaHistory] = useState<
    Array<{
      question: string;
      answer: string;
      covered_in_source: boolean;
      citations: Array<{ section: string; quote: string }>;
      follow_up_question: string;
    }>
  >([]);

  useEffect(() => {
    if (!selectedId && materials.length > 0) {
      setSelectedId(materials[0].id);
    }
  }, [materials, selectedId]);

  const active: UploadedMaterial | null = materials.find((m) => m.id === selectedId) ?? null;

  const analyzeM = useMutation({
    mutationFn: (materialId: string) => ahaApi.analyzeMaterialLab({ materialId }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["materials"] });
    },
  });

  const kitM = useMutation({
    mutationFn: (materialId: string) => ahaApi.convertMaterialKit({ materialId }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["materials"] });
      setTab("kit");
    },
  });

  const qaM = useMutation({
    mutationFn: ({ materialId, question }: { materialId: string; question: string }) =>
      ahaApi.askMaterialSource({ materialId, question }),
    onSuccess: (res, vars) => {
      setQaHistory((prev) => [{ question: vars.question, ...res }, ...prev]);
      setQaInput("");
    },
  });

  async function handleUpload(file?: File) {
    if (!file || !user) return;
    if (file.size > 15 * 1024 * 1024) {
      setUploadError("Files must be 15 MB or smaller.");
      return;
    }
    setUploadError("");
    setUploadStage("uploading");
    let storagePath = "";
    let ok = false;
    try {
      storagePath = await ahaDb.uploadPrivateMaterial(user.id, file);
      setUploadStage("extracting");
      const res = await ahaApi.processMaterial({
        storage_path: storagePath,
        file_name: file.name,
        file_type: file.type || "",
        subject: uploadSubject,
      });
      ok = true;
      setSelectedId(res.material.id);
      await materialsQ.refetch();
      // Immediately run multimodal diagram & handwritten notes intelligence
      analyzeM.mutate(res.material.id);
    } catch (e) {
      setUploadError(e instanceof Error ? e.message : "Could not process that file.");
    } finally {
      if (storagePath && !ok) {
        await ahaDb.removeStoragePath(storagePath).catch(() => {});
      }
      setUploadStage("");
      if (fileRef.current) fileRef.current.value = "";
    }
  }

  const analysis = active?.lab_analysis;
  const kit = active?.generated_kits;

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="AHA Multimodal Learning Lab"
        title="Turn diagrams, handwritten notes, and PDFs into active mastery"
        description="Upload textbooks, diagrams, screenshots, or handwritten pages. AHA inspects labeled components, spots note errors, builds flashcards & concept maps, and answers strictly from your source."
      />

      {/* Upload Bar */}
      <section className="rounded-2xl border border-border bg-card p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2.5">
            <select
              value={uploadSubject}
              onChange={(e) => setUploadSubject(e.target.value)}
              aria-label="Material subject"
              className="h-9 rounded-full border border-border bg-background px-3.5 text-[12.5px] outline-none focus:border-primary"
            >
              {SUBJECTS.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
            <input
              ref={fileRef}
              type="file"
              accept=".pdf,.txt,.md,.png,.jpg,.jpeg"
              className="hidden"
              onChange={(e) => void handleUpload(e.target.files?.[0])}
            />
            <button
              type="button"
              disabled={Boolean(uploadStage) || isDemo}
              onClick={() => fileRef.current?.click()}
              className={btnPrimary}
            >
              {uploadStage ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Upload className="h-3.5 w-3.5" />}
              {uploadStage === "uploading"
                ? "Uploading privately…"
                : uploadStage === "extracting"
                  ? "Extracting with vision AI…"
                  : "Upload PDF, diagram or notes"}
            </button>
          </div>
          <p className="text-[11.5px] text-muted-foreground">
            {isDemo
              ? "Demo Sandbox includes 2 pre-analyzed multimodal study samples below. Sign in to upload your own."
              : "Supports PDF, PNG, JPG, TXT, MD (≤ 15 MB) · private per-user storage"}
          </p>
        </div>
        {uploadError && (
          <p
            role="alert"
            className="mt-3 flex items-center gap-2 rounded-xl border border-destructive/30 bg-destructive/5 px-3 py-2 text-[12px] text-destructive"
          >
            <AlertCircle className="h-3.5 w-3.5 shrink-0" /> {uploadError}
          </p>
        )}
      </section>

      <div className="grid gap-4 lg:grid-cols-[270px_1fr]">
        {/* Material Library */}
        <aside className="rounded-2xl border border-border bg-card p-4">
          <p className="font-mono text-[9.5px] uppercase tracking-[0.14em] text-muted-foreground">
            Your study library ({materials.length})
          </p>
          <div className="mt-3 space-y-2">
            {materialsQ.isLoading ? (
              <div className="h-24 skeleton rounded-xl bg-secondary" />
            ) : materials.length === 0 ? (
              <p className="text-[12px] text-muted-foreground">
                Upload a diagram, handwritten sheet, screenshot, or PDF above to launch the Multimodal Lab.
              </p>
            ) : (
              materials.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => {
                    setSelectedId(m.id);
                    setQaHistory([]);
                    setFlippedCards({});
                  }}
                  className={`w-full rounded-xl border p-3 text-left transition-colors ${
                    active?.id === m.id
                      ? "border-primary bg-primary/10"
                      : "border-border hover:border-primary/40"
                  }`}
                >
                  <div className="flex items-start gap-2">
                    {m.file_type.startsWith("image/") ? (
                      <ImageIcon className="mt-0.5 h-3.5 w-3.5 shrink-0 text-primary" />
                    ) : (
                      <FileText className="mt-0.5 h-3.5 w-3.5 shrink-0 text-primary" />
                    )}
                    <div className="min-w-0">
                      <p className="truncate text-[12.5px] font-medium">{m.title || m.file_name}</p>
                      <p className="mt-0.5 truncate text-[10.5px] text-muted-foreground">
                        {m.subject || "General"} · {m.extraction_status}
                      </p>
                    </div>
                  </div>
                </button>
              ))
            )}
          </div>
        </aside>

        {/* Active Material Lab Workspace */}
        <section className="min-w-0 rounded-2xl border border-border bg-card p-5">
          {!active ? (
            <div className="py-12 text-center">
              <FlaskConical className="mx-auto h-6 w-6 text-muted-foreground" />
              <p className="mt-2.5 text-[14px] font-medium">Select or upload a study material</p>
              <p className="mt-1 text-[12px] text-muted-foreground">
                Inspect diagrams, audit handwritten notes, generate flashcards/mock exams, and ask source-grounded
                questions.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="flex flex-wrap items-start justify-between gap-3 border-b border-border pb-4">
                <div>
                  <span className="font-mono text-[9.5px] uppercase tracking-[0.14em] text-primary">
                    {active.subject || "General"} · {analysis?.content_kind?.replace(/_/g, " ") || "study material"}
                  </span>
                  <h2 className="mt-1 text-[17px] font-medium">{active.title || active.file_name}</h2>
                  <p className="mt-1 text-[12px] leading-relaxed text-muted-foreground">{active.summary}</p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => analyzeM.mutate(active.id)}
                    disabled={analyzeM.isPending}
                    className={btnGhost}
                  >
                    {analyzeM.isPending ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Sparkles className="h-3.5 w-3.5 text-primary" />}
                    {analysis?.analyzed_at ? "Re-scan multimodal" : "Analyze diagram & notes"}
                  </button>
                  <button
                    type="button"
                    onClick={() => kitM.mutate(active.id)}
                    disabled={kitM.isPending}
                    className={btnPrimary}
                  >
                    {kitM.isPending ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Layers className="h-3.5 w-3.5" />}
                    Convert to learning kit
                  </button>
                </div>
              </div>

              {(analyzeM.isError || kitM.isError || qaM.isError) && (
                <p
                  role="alert"
                  className="flex items-center gap-2 rounded-xl border border-destructive/30 bg-destructive/5 px-3 py-2 text-[12px] text-destructive"
                >
                  <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                  {(analyzeM.error || kitM.error || qaM.error) instanceof Error
                    ? ((analyzeM.error || kitM.error || qaM.error) as Error).message
                    : "AI processing failed. Please try again."}
                </p>
              )}

              {/* Mode Tabs */}
              <div className="flex flex-wrap gap-1.5">
                {(
                  [
                    { key: "overview", label: "Extracted Overview", icon: BookOpen },
                    { key: "diagram", label: "Diagram Understanding", icon: ImageIcon },
                    { key: "handwritten", label: "Handwritten Notes Audit", icon: PenTool },
                    { key: "kit", label: "Study Kit & Flashcards", icon: Layers },
                    { key: "qa", label: "Source-Grounded Q&A", icon: Search },
                  ] as const
                ).map((t) => (
                  <button
                    key={t.key}
                    type="button"
                    onClick={() => setTab(t.key)}
                    className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-[11.5px] transition-colors ${
                      tab === t.key
                        ? "border-primary bg-primary/10 font-medium text-primary"
                        : "border-border text-muted-foreground hover:border-primary/40"
                    }`}
                  >
                    <t.icon className="h-3 w-3" /> {t.label}
                  </button>
                ))}
              </div>

              {tab === "overview" && (
                <div className="space-y-4">
                  <div className="grid gap-3 sm:grid-cols-2">
                    {(active.topics || []).map((topic, idx) => (
                      <div key={idx} className="rounded-xl border border-border bg-background/60 p-3.5">
                        <p className="text-[13px] font-medium">{topic.name}</p>
                        <ul className="mt-2 space-y-1 text-[11.5px] text-muted-foreground">
                          {topic.key_points.map((kp, i) => (
                            <li key={i}>• {kp}</li>
                          ))}
                        </ul>
                        <div className="mt-2.5">
                          <Link
                            to="/learn"
                            search={{ subject: active.subject || "General", concept: topic.name }}
                            className="inline-flex items-center gap-1 text-[11.5px] font-medium text-primary hover:underline"
                          >
                            Diagnose this topic <ArrowRight className="h-3 w-3" />
                          </Link>
                        </div>
                      </div>
                    ))}
                  </div>
                  <div className="rounded-xl border border-border bg-secondary/30 p-3.5">
                    <p className="font-mono text-[9.5px] uppercase tracking-[0.14em] text-muted-foreground">
                      Extracted source text
                    </p>
                    <p className="mt-2 max-h-48 overflow-y-auto whitespace-pre-wrap text-[12px] leading-relaxed text-muted-foreground">
                      {active.extracted_content || "No text extracted."}
                    </p>
                  </div>
                </div>
              )}

              {tab === "diagram" && (
                <div className="space-y-4">
                  {!analysis?.diagram ? (
                    <p className="rounded-xl border border-dashed border-border p-6 text-center text-[12.5px] text-muted-foreground">
                      Click <strong>Analyze diagram &amp; notes</strong> above to run vision-based diagram analysis.
                    </p>
                  ) : !analysis.diagram.has_diagram ? (
                    <p className="rounded-xl border border-dashed border-border p-6 text-center text-[12.5px] text-muted-foreground">
                      {analysis.diagram.summary || "No primary labeled diagram detected in this document."}
                    </p>
                  ) : (
                    <>
                      <p className="text-[12.5px] leading-relaxed text-muted-foreground">{analysis.diagram.summary}</p>
                      {analysis.diagram.potential_label_errors.length > 0 && (
                        <div className="rounded-xl border border-rose-500/30 bg-rose-500/[0.06] p-4">
                          <p className="flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.14em] text-rose-600 dark:text-rose-400">
                            <AlertTriangle className="h-3.5 w-3.5" /> Potentially incorrect labels detected
                          </p>
                          <ul className="mt-2 space-y-1 text-[12px] text-foreground">
                            {analysis.diagram.potential_label_errors.map((err, i) => (
                              <li key={i}>• {err}</li>
                            ))}
                          </ul>
                        </div>
                      )}
                      <div className="grid gap-3 md:grid-cols-2">
                        <div className="rounded-xl border border-border p-4">
                          <p className="font-mono text-[9.5px] uppercase tracking-[0.14em] text-muted-foreground">
                            Labeled components
                          </p>
                          <div className="mt-2.5 space-y-2">
                            {analysis.diagram.labeled_components.map((c, i) => (
                              <div key={i} className="rounded-lg bg-secondary/50 p-2.5">
                                <p className="text-[12.5px] font-medium">{c.name}</p>
                                <p className="mt-0.5 text-[11.5px] text-muted-foreground">{c.role}</p>
                              </div>
                            ))}
                          </div>
                        </div>
                        <div className="space-y-3">
                          <div className="rounded-xl border border-border p-4">
                            <p className="font-mono text-[9.5px] uppercase tracking-[0.14em] text-muted-foreground">
                              Relationships
                            </p>
                            <ul className="mt-2 space-y-1.5 text-[12px] text-muted-foreground">
                              {analysis.diagram.relationships.map((r, i) => (
                                <li key={i}>• {r}</li>
                              ))}
                            </ul>
                          </div>
                          <div className="rounded-xl border border-primary/25 bg-primary/[0.04] p-4">
                            <p className="font-mono text-[9.5px] uppercase tracking-[0.14em] text-primary">
                              Explain these components
                            </p>
                            <div className="mt-2 space-y-2">
                              {analysis.diagram.component_questions.map((cq, i) => (
                                <div key={i} className="text-[12px]">
                                  <p className="font-medium text-foreground">{cq.component}</p>
                                  <p className="text-muted-foreground">{cq.question}</p>
                                </div>
                              ))}
                            </div>
                          </div>
                        </div>
                      </div>
                    </>
                  )}
                </div>
              )}

              {tab === "handwritten" && (
                <div className="space-y-4">
                  {!analysis?.handwritten ? (
                    <p className="rounded-xl border border-dashed border-border p-6 text-center text-[12.5px] text-muted-foreground">
                      Click <strong>Analyze diagram &amp; notes</strong> above to audit handwritten concepts, equations,
                      errors, and missing explanations.
                    </p>
                  ) : (
                    <>
                      {analysis.handwritten.possible_errors.length > 0 && (
                        <div className="rounded-xl border border-amber-500/35 bg-amber-500/[0.06] p-4">
                          <p className="flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.14em] text-amber-600 dark:text-amber-400">
                            <AlertTriangle className="h-3.5 w-3.5" /> Possible errors spotted in notes
                          </p>
                          <ul className="mt-2 space-y-1 text-[12px]">
                            {analysis.handwritten.possible_errors.map((e, i) => (
                              <li key={i}>• {e}</li>
                            ))}
                          </ul>
                        </div>
                      )}

                      <div className="grid gap-3 md:grid-cols-2">
                        <div className="rounded-xl border border-border p-4">
                          <p className="font-mono text-[9.5px] uppercase tracking-[0.14em] text-muted-foreground">
                            Equations &amp; Key Concepts
                          </p>
                          <div className="mt-2 flex flex-wrap gap-1.5">
                            {analysis.handwritten.important_concepts.map((c) => (
                              <span key={c} className="rounded-full border border-border px-2.5 py-0.5 text-[11px]">
                                {c}
                              </span>
                            ))}
                          </div>
                          {analysis.handwritten.equations.length > 0 && (
                            <div className="mt-3 space-y-1.5">
                              {analysis.handwritten.equations.map((eq, i) => (
                                <p key={i} className="rounded-lg bg-secondary/60 px-3 py-1.5 font-mono text-[11.5px]">
                                  {eq}
                                </p>
                              ))}
                            </div>
                          )}
                        </div>

                        <div className="rounded-xl border border-border p-4">
                          <p className="font-mono text-[9.5px] uppercase tracking-[0.14em] text-muted-foreground">
                            Missing Explanations &amp; Definitions
                          </p>
                          {analysis.handwritten.missing_explanations.length > 0 && (
                            <ul className="mt-2 space-y-1 text-[12px] text-muted-foreground">
                              {analysis.handwritten.missing_explanations.map((m, i) => (
                                <li key={i}>• {m}</li>
                              ))}
                            </ul>
                          )}
                          {analysis.handwritten.definitions.length > 0 && (
                            <div className="mt-3 space-y-1.5 border-t border-border pt-2.5">
                              {analysis.handwritten.definitions.map((d, i) => (
                                <p key={i} className="text-[11.5px] text-muted-foreground">
                                  <strong className="text-foreground">{d.term}:</strong> {d.definition}
                                </p>
                              ))}
                            </div>
                          )}
                        </div>
                      </div>
                    </>
                  )}
                </div>
              )}

              {tab === "kit" && (
                <div className="space-y-4">
                  {!kit?.flashcards?.length ? (
                    <p className="rounded-xl border border-dashed border-border p-6 text-center text-[12.5px] text-muted-foreground">
                      Click <strong>Convert to learning kit</strong> to generate conceptual flashcards, concept map,
                      practice prompts, and a mock exam launchpad.
                    </p>
                  ) : (
                    <>
                      <div>
                        <p className="font-mono text-[9.5px] uppercase tracking-[0.14em] text-muted-foreground">
                          Conceptual Flashcards (click to flip)
                        </p>
                        <div className="mt-2.5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                          {kit.flashcards.map((card, idx) => {
                            const flipped = Boolean(flippedCards[idx]);
                            return (
                              <button
                                key={idx}
                                type="button"
                                onClick={() => setFlippedCards((prev) => ({ ...prev, [idx]: !prev[idx] }))}
                                className={`flex min-h-[125px] flex-col justify-between rounded-xl border p-3.5 text-left transition-colors ${
                                  flipped
                                    ? "border-primary bg-primary/[0.08]"
                                    : "border-border bg-background/70 hover:border-primary/40"
                                }`}
                              >
                                <span className="font-mono text-[9px] uppercase tracking-[0.12em] text-primary">
                                  {flipped ? "Answer" : card.concept}
                                </span>
                                <p className="mt-2 text-[12px] leading-relaxed">
                                  {flipped ? card.back : card.front}
                                </p>
                                <span className="mt-2 text-[10px] text-muted-foreground">
                                  {flipped ? "Click for question" : "Click to reveal"}
                                </span>
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      {kit.concept_map?.nodes?.length ? (
                        <div className="rounded-xl border border-border p-4">
                          <p className="font-mono text-[9.5px] uppercase tracking-[0.14em] text-muted-foreground">
                            Material Concept Map
                          </p>
                          <div className="mt-2.5 grid gap-2 sm:grid-cols-2">
                            {kit.concept_map.edges.map((edge, i) => {
                              const from = kit.concept_map?.nodes.find((n) => n.id === edge.from)?.label || edge.from;
                              const to = kit.concept_map?.nodes.find((n) => n.id === edge.to)?.label || edge.to;
                              return (
                                <div key={i} className="rounded-lg border border-border bg-background/60 px-3 py-2 text-[11.5px]">
                                  <strong>{from}</strong>{" "}
                                  <span className="font-mono text-[10px] text-primary">→ {edge.relation} →</span>{" "}
                                  <strong>{to}</strong>
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      ) : null}

                      <div className="flex flex-wrap gap-2 pt-1">
                        <Link
                          to="/exam"
                          search={{ subject: active.subject || "General", topics: (kit.mock_exam_topics || []).join(",") }}
                          className={btnPrimary}
                        >
                          Generate Mock Exam from material <ArrowRight className="h-3.5 w-3.5" />
                        </Link>
                        <Link
                          to="/learn"
                          search={{ subject: active.subject || "General", concept: active.topics?.[0]?.name || active.title }}
                          className={btnGhost}
                        >
                          Launch 6-stage Diagnostic
                        </Link>
                      </div>
                    </>
                  )}
                </div>
              )}

              {tab === "qa" && (
                <div className="space-y-4">
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      if (!qaInput.trim() || qaM.isPending) return;
                      qaM.mutate({ materialId: active.id, question: qaInput.trim() });
                    }}
                    className="flex gap-2"
                  >
                    <input
                      value={qaInput}
                      onChange={(e) => setQaInput(e.target.value)}
                      placeholder={`Ask anything grounded strictly in "${active.title || active.file_name}"…`}
                      className="h-10 flex-1 rounded-full border border-border bg-background px-4 text-[13px] outline-none focus:border-primary"
                    />
                    <button type="submit" disabled={!qaInput.trim() || qaM.isPending} className={btnPrimary}>
                      {qaM.isPending ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : "Ask source"}
                    </button>
                  </form>

                  {qaHistory.length === 0 ? (
                    <p className="rounded-xl border border-dashed border-border p-6 text-center text-[12px] text-muted-foreground">
                      Answers cite exact extracted sections and transparently disclose if your document does not
                      cover the question — never fabricating page references.
                    </p>
                  ) : (
                    <div className="space-y-3">
                      {qaHistory.map((item, i) => (
                        <div key={i} className="rounded-xl border border-border bg-background/60 p-4">
                          <p className="text-[12.5px] font-medium">Q: {item.question}</p>
                          <p className="mt-2 text-[12.5px] leading-relaxed text-muted-foreground">{item.answer}</p>
                          {!item.covered_in_source && (
                            <p className="mt-2 font-mono text-[10px] uppercase text-amber-600 dark:text-amber-400">
                              Not fully covered in uploaded document
                            </p>
                          )}
                          {item.citations.length > 0 && (
                            <div className="mt-3 space-y-1.5 border-t border-border pt-2.5">
                              {item.citations.map((c, ci) => (
                                <p key={ci} className="text-[11px] text-muted-foreground">
                                  <strong className="text-primary">[{c.section}]</strong> “{c.quote}”
                                </p>
                              ))}
                            </div>
                          )}
                          {item.follow_up_question && (
                            <p className="mt-2.5 text-[11.5px] text-[#0891B2] dark:text-[#22D3EE]">
                              Check yourself: {item.follow_up_question}
                            </p>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
