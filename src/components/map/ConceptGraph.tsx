import { useMemo } from "react";
import type { Concept, PatternStatus } from "@/types/database";

const NODE_W = 172;
const NODE_H = 46;
const GAP_X = 74;
const GAP_Y = 14;

const EDGE = "#8B5CF6";
const EDGE_WEAK = "#F59E0B";
const EDGE_HOT = "#A78BFA";

export interface GraphPatternSummary {
  id: string;
  name: string;
  concept: string;
  status: PatternStatus;
  frequency: number;
}

function truncate(value: string, max: number): string {
  const text = value || "";
  return text.length > max ? `${text.slice(0, max - 1)}…` : text;
}

const key = (value?: string) => (value || "").trim().toLowerCase().replace(/\s+/g, " ");

function tokens(value: string): Set<string> {
  return new Set(
    key(value)
      .replace(/[^a-z0-9\s]/g, " ")
      .split(/\s+/)
      .filter((word) => word.length > 3),
  );
}

function matchConcept(name: string, byName: Map<string, Concept>, concepts: Concept[]): Concept | null {
  const wanted = key(name);
  if (!wanted) return null;
  const exact = byName.get(wanted);
  if (exact) return exact;

  const contains = concepts.find((c) => {
    const other = key(c.name);
    return other && (other.includes(wanted) || wanted.includes(other));
  });
  if (contains) return contains;

  const wantedTokens = tokens(wanted);
  if (!wantedTokens.size) return null;
  let best: Concept | null = null;
  let bestShared = 0;
  concepts.forEach((c) => {
    const have = tokens(c.name);
    let shared = 0;
    wantedTokens.forEach((word) => {
      if (have.has(word)) shared += 1;
    });
    if (shared > bestShared) {
      bestShared = shared;
      best = c;
    }
  });
  return bestShared >= 2 ? best : null;
}

interface LayoutNode {
  concept: Concept;
  x: number;
  y: number;
}

interface LayoutEdge {
  id: string;
  from: LayoutNode;
  to: LayoutNode;
  fromId: string;
  toId: string;
  weak: boolean;
}

function buildLayout(concepts: Concept[]) {
  const byName = new Map<string, Concept>();
  concepts.forEach((c) => byName.set(key(c.name), c));

  const parents = new Map<string, Concept[]>();
  let unmapped = 0;
  concepts.forEach((c) => {
    const list: Concept[] = [];
    const seen = new Set<string>();
    (c.prerequisites || []).forEach((name) => {
      const parent = matchConcept(name, byName, concepts);
      if (!parent || parent.id === c.id || seen.has(parent.id)) {
        if (!parent) unmapped += 1;
        return;
      }
      seen.add(parent.id);
      list.push(parent);
    });
    parents.set(c.id, list);
  });

  const depth = new Map<string, number>(concepts.map((c) => [c.id, 0]));
  for (let pass = 0; pass < 10; pass += 1) {
    let changed = false;
    concepts.forEach((c) => {
      const list = parents.get(c.id) || [];
      const next = list.length ? Math.max(...list.map((p) => (depth.get(p.id) || 0) + 1)) : 0;
      if (next !== depth.get(c.id)) {
        depth.set(c.id, next);
        changed = true;
      }
    });
    if (!changed) break;
  }

  const columns = new Map<number, Concept[]>();
  concepts.forEach((c) => {
    const column = Math.min(depth.get(c.id) || 0, 5);
    const list = columns.get(column) ?? [];
    list.push(c);
    columns.set(column, list);
  });

  const maxRows = Math.max(1, ...[...columns.values()].map((list) => list.length));
  const height = maxRows * (NODE_H + GAP_Y) - GAP_Y;
  const nodes: LayoutNode[] = [];

  [...columns.entries()]
    .sort((a, b) => a[0] - b[0])
    .forEach(([column, list]) => {
      const listHeight = list.length * (NODE_H + GAP_Y) - GAP_Y;
      const offset = Math.max(0, (height - listHeight) / 2);
      list.forEach((concept, index) => {
        nodes.push({
          concept,
          x: column * (NODE_W + GAP_X),
          y: offset + index * (NODE_H + GAP_Y),
        });
      });
    });

  const position = new Map<string, LayoutNode>(nodes.map((n) => [n.concept.id, n]));
  const edges: LayoutEdge[] = [];
  const drawn = new Set<string>();
  concepts.forEach((c) => {
    (parents.get(c.id) || []).forEach((parent) => {
      const from = position.get(parent.id);
      const to = position.get(c.id);
      const id = `${parent.id}-${c.id}`;
      if (!from || !to || drawn.has(id)) return;
      drawn.add(id);
      edges.push({
        id,
        from,
        to,
        fromId: parent.id,
        toId: c.id,
        weak: (parent.mastery_score || 0) < 50,
      });
    });
  });

  const columnCount = Math.max(1, ...[...columns.keys()].map((k) => k + 1));
  return {
    nodes,
    edges,
    unmapped,
    width: Math.max(columnCount * (NODE_W + GAP_X) - GAP_X, 300),
    height: Math.max(height, 160),
  };
}

function chainOf(edges: LayoutEdge[], selectedId: string | null): Set<string> | null {
  if (!selectedId) return null;
  const up = new Map<string, string[]>();
  const down = new Map<string, string[]>();
  edges.forEach((edge) => {
    const upList = up.get(edge.toId) ?? [];
    upList.push(edge.fromId);
    up.set(edge.toId, upList);

    const downList = down.get(edge.fromId) ?? [];
    downList.push(edge.toId);
    down.set(edge.fromId, downList);
  });

  const ids = new Set<string>([selectedId]);
  const walk = (map: Map<string, string[]>) => {
    const stack = [selectedId];
    while (stack.length) {
      const current = stack.pop();
      if (!current) continue;
      (map.get(current) || []).forEach((next) => {
        if (ids.has(next)) return;
        ids.add(next);
        stack.push(next);
      });
    }
  };
  walk(up);
  walk(down);
  return ids;
}

export default function ConceptGraph({
  concepts,
  patterns = [],
  selectedId,
  onSelect,
}: {
  concepts: Concept[];
  patterns?: GraphPatternSummary[];
  selectedId: string | null;
  onSelect: (c: Concept) => void;
}) {
  const { nodes, edges, unmapped, width, height } = useMemo(() => buildLayout(concepts), [concepts]);

  const patternCount = useMemo(() => {
    const map = new Map<string, number>();
    patterns
      .filter((p) => p.status !== "resolved")
      .forEach((p) => {
        const name = key(p.concept);
        map.set(name, (map.get(name) || 0) + 1);
      });
    return map;
  }, [patterns]);

  const chain = useMemo(() => chainOf(edges, selectedId), [edges, selectedId]);

  if (!concepts.length) return null;

  return (
    <div>
      <div className="overflow-x-auto pb-2">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          width={width}
          height={height}
          className="max-w-none text-foreground"
          role="group"
          aria-label="Concept dependency graph"
        >
          <defs>
            {[
              { id: "aha-edge", fill: EDGE },
              { id: "aha-edge-weak", fill: EDGE_WEAK },
              { id: "aha-edge-hot", fill: EDGE_HOT },
            ].map((marker) => (
              <marker
                key={marker.id}
                id={marker.id}
                viewBox="0 0 8 8"
                refX="7"
                refY="4"
                markerWidth="7"
                markerHeight="7"
                orient="auto"
              >
                <path d="M 0 0 L 8 4 L 0 8 z" fill={marker.fill} />
              </marker>
            ))}
          </defs>

          {edges.map((edge) => {
            const x1 = edge.from.x + NODE_W;
            const y1 = edge.from.y + NODE_H / 2;
            const x2 = edge.to.x;
            const y2 = edge.to.y + NODE_H / 2;
            const mid = (x1 + x2) / 2;
            const hot = chain ? chain.has(edge.fromId) && chain.has(edge.toId) : false;
            const faded = Boolean(chain) && !hot;
            const color = hot ? EDGE_HOT : edge.weak ? EDGE_WEAK : EDGE;
            return (
              <path
                key={edge.id}
                d={`M ${x1} ${y1} C ${mid} ${y1}, ${mid} ${y2}, ${x2} ${y2}`}
                fill="none"
                stroke={color}
                strokeWidth={hot ? 2.4 : 1.6}
                strokeOpacity={faded ? 0.16 : hot ? 1 : edge.weak ? 0.7 : 0.55}
                strokeDasharray={edge.weak && !hot ? "5 4" : undefined}
                markerEnd={`url(#${hot ? "aha-edge-hot" : edge.weak ? "aha-edge-weak" : "aha-edge"})`}
              >
                <title>{`${edge.from.concept.name} → ${edge.to.concept.name}`}</title>
              </path>
            );
          })}

          {nodes.map((node) => {
            const concept = node.concept;
            const selected = concept.id === selectedId;
            const dim = Boolean(chain) && !chain?.has(concept.id);
            const count = patternCount.get(key(concept.name)) || 0;
            return (
              <g
                key={concept.id}
                role="button"
                tabIndex={0}
                aria-label={`${concept.name}, ${Math.round(concept.mastery_score || 0)} percent mastery`}
                onClick={() => onSelect(concept)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    onSelect(concept);
                  }
                }}
                style={{ cursor: "pointer", opacity: dim ? 0.45 : 1 }}
              >
                <rect
                  x={node.x}
                  y={node.y}
                  width={NODE_W}
                  height={NODE_H}
                  rx={12}
                  style={{
                    fill: "hsl(var(--card))",
                    stroke: selected ? EDGE : "hsl(var(--border))",
                    strokeWidth: selected ? 1.8 : 1,
                  }}
                />
                <circle
                  cx={node.x + 13}
                  cy={node.y + NODE_H / 2}
                  r={3.5}
                  fill={
                    concept.mastery_status === "mastered"
                      ? "#10B981"
                      : concept.mastery_status === "almost_mastered"
                        ? "#22D3EE"
                        : concept.mastery_status === "needs_improvement"
                          ? "#F59E0B"
                          : EDGE
                  }
                />
                <text
                  x={node.x + 24}
                  y={node.y + NODE_H / 2 + 4}
                  fontSize="11.5"
                  fontWeight="500"
                  fill="currentColor"
                >
                  {truncate(concept.name, 18)}
                </text>
                <text
                  x={node.x + NODE_W - 12}
                  y={node.y + NODE_H / 2 + 4}
                  fontSize="10.5"
                  textAnchor="end"
                  fill="currentColor"
                  opacity="0.55"
                >
                  {Math.round(concept.mastery_score || 0)}%
                </text>
                {count > 0 && (
                  <g>
                    <circle cx={node.x + NODE_W - 10} cy={node.y + 10} r={6.5} fill="#F59E0B" />
                    <text
                      x={node.x + NODE_W - 10}
                      y={node.y + 13}
                      fontSize="8"
                      textAnchor="middle"
                      fill="#09090F"
                      fontWeight="700"
                    >
                      {count}
                    </text>
                  </g>
                )}
              </g>
            );
          })}
        </svg>
      </div>

      <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[10px] text-muted-foreground">
        <span className="inline-flex items-center gap-1.5">
          <span className="h-[2px] w-5 bg-[#8B5CF6]" /> prerequisite
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-[2px] w-5 border-t-2 border-dashed border-[#F59E0B]" /> weak prerequisite
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="grid h-3 w-3 place-items-center rounded-full bg-[#F59E0B] text-[7px] font-bold text-[#09090F]">
            n
          </span>
          open misconceptions
        </span>
        <span className="tnum">
          {edges.length} link{edges.length === 1 ? "" : "s"}
        </span>
        {unmapped > 0 && (
          <span>
            {unmapped} prerequisite{unmapped === 1 ? "" : "s"} not on this map yet
          </span>
        )}
      </div>
    </div>
  );
}
