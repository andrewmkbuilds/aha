import { Maximize2, ZoomIn, ZoomOut } from "lucide-react";
import { useMemo, useRef, useState } from "react";
import type { Concept, ForgettingItem, KnowledgeGap, PatternStatus } from "@/types/database";

export interface NeuralPatternSummary {
  id: string;
  name: string;
  concept: string;
  status: PatternStatus;
  frequency: number;
}

export type NeuralNodeState =
  | "mastered"
  | "partial"
  | "learning"
  | "weak"
  | "misconception"
  | "unexplored"
  | "at_risk";

export const NEURAL_STATE_META: Record<NeuralNodeState, { label: string; color: string; strokeDash?: string }> = {
  mastered: { label: "Fully mastered", color: "#10B981" },
  partial: { label: "Partially understood", color: "#22D3EE" },
  learning: { label: "Currently learning", color: "#8B5CF6" },
  weak: { label: "Weak understanding", color: "#F59E0B" },
  misconception: { label: "Misconception detected", color: "#F43F5E" },
  at_risk: { label: "At risk of forgetting", color: "#FB923C" },
  unexplored: { label: "Not yet explored / Gap", color: "#94A3B8", strokeDash: "4 3" },
};

interface UniverseNode {
  id: string;
  name: string;
  subject: string;
  mastery: number;
  state: NeuralNodeState;
  misconceptionCount: number;
  retention?: number;
  x: number;
  y: number;
  concept?: Concept;
  gap?: KnowledgeGap;
}

interface UniverseEdge {
  id: string;
  from: UniverseNode;
  to: UniverseNode;
  crossSubject: boolean;
  weak: boolean;
  isGapEdge: boolean;
}

const norm = (s?: string) => (s || "").trim().toLowerCase();

function classifyState(
  c: Concept,
  openMisc: number,
  forgetting?: ForgettingItem,
): NeuralNodeState {
  if (openMisc > 0) return "misconception";
  if (c.mastery_status === "not_started" || c.attempts === 0) return "unexplored";
  if (forgetting && (forgetting.status === "at_risk" || forgetting.status === "needs_review")) {
    return "at_risk";
  }
  if (c.mastery_status === "mastered") return "mastered";
  if (c.mastery_status === "almost_mastered") return "partial";
  if (c.mastery_status === "needs_improvement" || c.mastery_score < 50) return "weak";
  return "learning";
}

function truncate(text: string, max: number): string {
  return text.length > max ? `${text.slice(0, max - 1)}…` : text;
}

export default function NeuralUniverse({
  concepts,
  patterns,
  forgetting,
  gaps,
  selectedId,
  onSelectConcept,
  onSelectGap,
}: {
  concepts: Concept[];
  patterns: NeuralPatternSummary[];
  forgetting: ForgettingItem[];
  gaps: KnowledgeGap[];
  selectedId: string | null;
  onSelectConcept: (c: Concept) => void;
  onSelectGap: (g: KnowledgeGap) => void;
}) {
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [dragging, setDragging] = useState(false);
  const dragOrigin = useRef({ x: 0, y: 0, px: 0, py: 0 });

  const layout = useMemo(() => {
    const miscCountByConcept = new Map<string, number>();
    patterns
      .filter((p) => p.status !== "resolved")
      .forEach((p) => {
        const k = norm(p.concept);
        miscCountByConcept.set(k, (miscCountByConcept.get(k) || 0) + 1);
      });

    const forgetByConcept = new Map<string, ForgettingItem>();
    forgetting.forEach((f) => forgetByConcept.set(norm(f.name), f));

    // Group real concepts + open AI-discovered gaps by subject cluster
    const subjectMap = new Map<string, { concepts: Concept[]; gaps: KnowledgeGap[] }>();
    concepts.forEach((c) => {
      const subj = c.subject || "General";
      const bucket = subjectMap.get(subj) ?? { concepts: [], gaps: [] };
      bucket.concepts.push(c);
      subjectMap.set(subj, bucket);
    });
    const existingNames = new Set(concepts.map((c) => norm(c.name)));
    gaps
      .filter((g) => g.status === "open" && !existingNames.has(norm(g.concept)))
      .forEach((g) => {
        const subj = g.subject || "General";
        const bucket = subjectMap.get(subj) ?? { concepts: [], gaps: [] };
        bucket.gaps.push(g);
        subjectMap.set(subj, bucket);
      });

    const subjects = [...subjectMap.entries()];
    const cols = Math.max(1, Math.min(2, subjects.length));
    const clusterW = 470;
    const clusterH = 310;
    const padX = 56;
    const padY = 52;

    const clusters: Array<{
      subject: string;
      cx: number;
      cy: number;
      rx: number;
      ry: number;
      count: number;
    }> = [];
    const nodes: UniverseNode[] = [];

    subjects.forEach(([subject, bucket], idx) => {
      const col = idx % cols;
      const row = Math.floor(idx / cols);
      const cx = padX + clusterW / 2 + col * (clusterW + 46);
      const cy = padY + clusterH / 2 + row * (clusterH + 46);
      const totalItems = bucket.concepts.length + bucket.gaps.length;
      clusters.push({
        subject,
        cx,
        cy,
        rx: clusterW / 2 - 14,
        ry: clusterH / 2 - 16,
        count: totalItems,
      });

      const items: Array<{ kind: "concept"; c: Concept } | { kind: "gap"; g: KnowledgeGap }> = [
        ...bucket.concepts.map((c) => ({ kind: "concept" as const, c })),
        ...bucket.gaps.map((g) => ({ kind: "gap" as const, g })),
      ];

      items.forEach((item, i) => {
        const angle = (i / Math.max(1, items.length)) * Math.PI * 2 - Math.PI / 2;
        const ringRadiusX = items.length === 1 ? 0 : Math.min(152, 75 + items.length * 14);
        const ringRadiusY = items.length === 1 ? 0 : Math.min(102, 54 + items.length * 9);
        const x = cx + Math.cos(angle) * ringRadiusX;
        const y = cy + Math.sin(angle) * ringRadiusY;

        if (item.kind === "concept") {
          const openMisc = miscCountByConcept.get(norm(item.c.name)) || 0;
          const f = forgetByConcept.get(norm(item.c.name));
          nodes.push({
            id: item.c.id,
            name: item.c.name,
            subject,
            mastery: Math.round(item.c.mastery_score || 0),
            state: classifyState(item.c, openMisc, f),
            misconceptionCount: openMisc,
            retention: f?.retention,
            x,
            y,
            concept: item.c,
          });
        } else {
          nodes.push({
            id: `gap-${item.g.id}`,
            name: item.g.concept,
            subject,
            mastery: 0,
            state: "unexplored",
            misconceptionCount: 0,
            x,
            y,
            gap: item.g,
          });
        }
      });
    });

    const nodeByName = new Map<string, UniverseNode>();
    nodes.forEach((n) => nodeByName.set(norm(n.name), n));

    const edges: UniverseEdge[] = [];
    const seen = new Set<string>();

    nodes.forEach((node) => {
      const prereqs = node.concept?.prerequisites ?? node.gap?.weak_prerequisites ?? [];
      prereqs.forEach((pName) => {
        const parent = nodeByName.get(norm(pName));
        if (!parent || parent.id === node.id) return;
        const edgeId = `${parent.id}->${node.id}`;
        if (seen.has(edgeId)) return;
        seen.add(edgeId);
        edges.push({
          id: edgeId,
          from: parent,
          to: node,
          crossSubject: norm(parent.subject) !== norm(node.subject),
          weak: parent.mastery < 60 || parent.state === "misconception",
          isGapEdge: Boolean(node.gap),
        });
      });
    });

    const rows = Math.max(1, Math.ceil(subjects.length / cols));
    const width = padX * 2 + cols * clusterW + (cols - 1) * 46;
    const height = padY * 2 + rows * clusterH + (rows - 1) * 46;

    return { clusters, nodes, edges, width, height };
  }, [concepts, patterns, forgetting, gaps]);

  const activeEdges = useMemo(() => {
    if (!selectedId) return null;
    const ids = new Set<string>([selectedId]);
    layout.edges.forEach((e) => {
      if (e.from.id === selectedId || e.to.id === selectedId) {
        ids.add(e.from.id);
        ids.add(e.to.id);
      }
    });
    return ids;
  }, [layout.edges, selectedId]);

  const crossCount = layout.edges.filter((e) => e.crossSubject).length;

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[10.5px] text-muted-foreground">
          <span>
            <strong className="font-medium text-foreground tnum">{layout.nodes.length}</strong> nodes
          </span>
          <span>
            <strong className="font-medium text-foreground tnum">{layout.edges.length}</strong> dependency links
          </span>
          {crossCount > 0 && (
            <span className="text-[#22D3EE]">
              <strong className="font-medium tnum">{crossCount}</strong> cross-subject bridge
              {crossCount === 1 ? "" : "s"}
            </span>
          )}
          <span className="hidden sm:inline">· Drag to pan, scroll or use controls to zoom</span>
        </div>
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => setZoom((z) => Math.max(0.55, Math.round((z - 0.15) * 100) / 100))}
            aria-label="Zoom out"
            className="grid h-7 w-7 place-items-center rounded-lg border border-border bg-background text-muted-foreground hover:border-primary/40 hover:text-foreground"
          >
            <ZoomOut className="h-3.5 w-3.5" />
          </button>
          <span className="w-10 text-center font-mono text-[10.5px] text-muted-foreground tnum">
            {Math.round(zoom * 100)}%
          </span>
          <button
            type="button"
            onClick={() => setZoom((z) => Math.min(1.9, Math.round((z + 0.15) * 100) / 100))}
            aria-label="Zoom in"
            className="grid h-7 w-7 place-items-center rounded-lg border border-border bg-background text-muted-foreground hover:border-primary/40 hover:text-foreground"
          >
            <ZoomIn className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => {
              setZoom(1);
              setPan({ x: 0, y: 0 });
            }}
            aria-label="Reset view"
            className="grid h-7 w-7 place-items-center rounded-lg border border-border bg-background text-muted-foreground hover:border-primary/40 hover:text-foreground"
          >
            <Maximize2 className="h-3 w-3" />
          </button>
        </div>
      </div>

      <div
        className="relative h-[470px] w-full overflow-hidden rounded-2xl border border-border bg-background/70 select-none"
        style={{ cursor: dragging ? "grabbing" : "grab" }}
        onWheel={(e) => {
          if (e.ctrlKey || Math.abs(e.deltaY) > 0) {
            e.preventDefault();
            setZoom((z) => Math.max(0.55, Math.min(1.9, z - e.deltaY * 0.0012)));
          }
        }}
        onPointerDown={(e) => {
          if ((e.target as HTMLElement).closest("[data-neural-node='true']")) return;
          setDragging(true);
          dragOrigin.current = { x: e.clientX, y: e.clientY, px: pan.x, py: pan.y };
          (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
        }}
        onPointerMove={(e) => {
          if (!dragging) return;
          setPan({
            x: dragOrigin.current.px + (e.clientX - dragOrigin.current.x),
            y: dragOrigin.current.py + (e.clientY - dragOrigin.current.y),
          });
        }}
        onPointerUp={() => setDragging(false)}
      >
        {/* Subtle neural coordinate grid */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-45 grid-lines"
        />

        <svg
          viewBox={`0 0 ${layout.width} ${layout.height}`}
          className="h-full w-full text-foreground"
          role="group"
          aria-label="Interactive AHA Neural Knowledge Universe"
        >
          <defs>
            <marker id="nm-arrow" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="6" markerHeight="6" orient="auto">
              <path d="M 0 0 L 8 4 L 0 8 z" fill="#8B5CF6" />
            </marker>
            <marker id="nm-arrow-weak" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="6" markerHeight="6" orient="auto">
              <path d="M 0 0 L 8 4 L 0 8 z" fill="#F59E0B" />
            </marker>
            <marker id="nm-arrow-cross" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="6" markerHeight="6" orient="auto">
              <path d="M 0 0 L 8 4 L 0 8 z" fill="#22D3EE" />
            </marker>
          </defs>

          <g transform={`translate(${pan.x} ${pan.y}) scale(${zoom})`}>
            {/* Subject-level cluster zones */}
            {layout.clusters.map((cluster) => (
              <g key={cluster.subject}>
                <ellipse
                  cx={cluster.cx}
                  cy={cluster.cy}
                  rx={cluster.rx}
                  ry={cluster.ry}
                  fill="hsl(var(--primary) / 0.035)"
                  stroke="hsl(var(--border))"
                  strokeDasharray="6 6"
                  strokeWidth={1.1}
                />
                <text
                  x={cluster.cx}
                  y={cluster.cy - cluster.ry + 22}
                  textAnchor="middle"
                  fontSize="11"
                  fontWeight="600"
                  letterSpacing="0.14em"
                  fill="hsl(var(--muted-foreground))"
                >
                  {cluster.subject.toUpperCase()} · {cluster.count}
                </text>
              </g>
            ))}

            {/* Animated prerequisite & cross-subject dependency connections */}
            {layout.edges.map((edge) => {
              const dx = edge.to.x - edge.from.x;
              const dy = edge.to.y - edge.from.y;
              const dist = Math.hypot(dx, dy) || 1;
              const rFrom = 31;
              const rTo = 34;
              const x1 = edge.from.x + (dx / dist) * rFrom;
              const y1 = edge.from.y + (dy / dist) * rFrom;
              const x2 = edge.to.x - (dx / dist) * rTo;
              const y2 = edge.to.y - (dy / dist) * rTo;
              const mx = (x1 + x2) / 2 - dy * 0.1;
              const my = (y1 + y2) / 2 + dx * 0.1;
              const pathD = `M ${x1} ${y1} Q ${mx} ${my} ${x2} ${y2}`;

              const isFocused = activeEdges
                ? activeEdges.has(edge.from.id) && activeEdges.has(edge.to.id)
                : false;
              const faded = Boolean(activeEdges) && !isFocused;
              const stroke = edge.crossSubject
                ? "#22D3EE"
                : edge.weak || edge.isGapEdge
                  ? "#F59E0B"
                  : "#8B5CF6";
              const marker = edge.crossSubject
                ? "url(#nm-arrow-cross)"
                : edge.weak || edge.isGapEdge
                  ? "url(#nm-arrow-weak)"
                  : "url(#nm-arrow)";

              return (
                <g key={edge.id} opacity={faded ? 0.14 : isFocused ? 0.98 : 0.65}>
                  <path
                    d={pathD}
                    fill="none"
                    stroke={stroke}
                    strokeWidth={isFocused ? 2.4 : edge.crossSubject ? 1.9 : 1.5}
                    strokeDasharray={edge.weak || edge.isGapEdge ? "5 4" : undefined}
                    markerEnd={marker}
                  >
                    <title>
                      {edge.from.name} → {edge.to.name}
                      {edge.crossSubject ? " (cross-subject link)" : ""}
                    </title>
                  </path>
                  {/* Animated travelling signal dot */}
                  <circle r={isFocused ? 3 : 2.2} fill={stroke}>
                    <animateMotion dur={edge.crossSubject ? "3.4s" : "4.2s"} repeatCount="indefinite" path={pathD} />
                  </circle>
                </g>
              );
            })}

            {/* Concept & Gap Nodes */}
            {layout.nodes.map((node) => {
              const meta = NEURAL_STATE_META[node.state];
              const isSelected = selectedId === node.id;
              const faded = Boolean(activeEdges) && !activeEdges?.has(node.id);
              const radius = 26;
              const circ = 2 * Math.PI * radius;
              const dashOffset = circ * (1 - node.mastery / 100);

              return (
                <g
                  key={node.id}
                  data-neural-node="true"
                  role="button"
                  tabIndex={0}
                  aria-label={`${node.name}, ${meta.label}, ${node.mastery} percent mastery`}
                  onClick={() => {
                    if (node.concept) onSelectConcept(node.concept);
                    else if (node.gap) onSelectGap(node.gap);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      if (node.concept) onSelectConcept(node.concept);
                      else if (node.gap) onSelectGap(node.gap);
                    }
                  }}
                  style={{ cursor: "pointer", opacity: faded ? 0.3 : 1 }}
                >
                  {/* Subtle halo for selected or misconception nodes */}
                  {(isSelected || node.state === "misconception") && (
                    <circle
                      cx={node.x}
                      cy={node.y}
                      r={radius + 7}
                      fill={meta.color}
                      fillOpacity={isSelected ? 0.16 : 0.1}
                    />
                  )}

                  {/* Base node disc */}
                  <circle
                    cx={node.x}
                    cy={node.y}
                    r={radius}
                    fill="hsl(var(--card))"
                    stroke={isSelected ? meta.color : "hsl(var(--border))"}
                    strokeWidth={isSelected ? 2 : 1.2}
                    strokeDasharray={meta.strokeDash}
                  />

                  {/* Mastery progress ring */}
                  {node.mastery > 0 && (
                    <circle
                      cx={node.x}
                      cy={node.y}
                      r={radius}
                      fill="none"
                      stroke={meta.color}
                      strokeWidth={3}
                      strokeLinecap="round"
                      strokeDasharray={circ}
                      strokeDashoffset={dashOffset}
                      transform={`rotate(-90 ${node.x} ${node.y})`}
                    />
                  )}

                  {/* Center percentage or GAP tag */}
                  <text
                    x={node.x}
                    y={node.y + 4}
                    textAnchor="middle"
                    fontSize={node.gap ? "9.5" : "11"}
                    fontWeight="600"
                    fill={node.gap ? "#F59E0B" : "currentColor"}
                  >
                    {node.gap ? "GAP" : node.state === "unexplored" ? "NEW" : `${node.mastery}%`}
                  </text>

                  {/* Misconception counter pill */}
                  {node.misconceptionCount > 0 && (
                    <g>
                      <circle cx={node.x + 19} cy={node.y - 19} r={8} fill="#F43F5E" />
                      <text
                        x={node.x + 19}
                        y={node.y - 16}
                        textAnchor="middle"
                        fontSize="8.5"
                        fontWeight="700"
                        fill="#FFFFFF"
                      >
                        {node.misconceptionCount}
                      </text>
                    </g>
                  )}

                  {/* Label Pill beneath node */}
                  <rect
                    x={node.x - 66}
                    y={node.y + radius + 6}
                    width={132}
                    height={20}
                    rx={10}
                    fill="hsl(var(--card) / 0.92)"
                    stroke={isSelected ? meta.color : "hsl(var(--border))"}
                    strokeWidth={0.9}
                  />
                  <text
                    x={node.x}
                    y={node.y + radius + 19}
                    textAnchor="middle"
                    fontSize="10"
                    fontWeight="500"
                    fill="currentColor"
                  >
                    {truncate(node.name, 20)}
                  </text>
                </g>
              );
            })}
          </g>
        </svg>
      </div>

      {/* 7-State Legend */}
      <div className="flex flex-wrap items-center gap-x-3.5 gap-y-1.5 text-[10.5px] text-muted-foreground">
        {(Object.entries(NEURAL_STATE_META) as Array<[NeuralNodeState, { label: string; color: string }]>).map(
          ([k, meta]) => (
            <span key={k} className="inline-flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full" style={{ background: meta.color }} />
              {meta.label}
            </span>
          ),
        )}
        <span className="inline-flex items-center gap-1.5">
          <span className="h-[2px] w-4 bg-[#22D3EE]" /> Cross-subject link
        </span>
      </div>
    </div>
  );
}
