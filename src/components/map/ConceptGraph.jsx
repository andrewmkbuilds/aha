import { useMemo } from "react";

const NODE_W = 172;
const NODE_H = 46;
const GAP_X = 74;
const GAP_Y = 14;

function truncate(value, max) {
  const text = value || "";
  return text.length > max ? `${text.slice(0, max - 1)}…` : text;
}

function buildLayout(concepts) {
  const byName = new Map();
  concepts.forEach((c) => byName.set((c.name || "").trim().toLowerCase(), c));

  const parents = new Map();
  concepts.forEach((c) => {
    const list = (c.prerequisites || [])
      .map((p) => byName.get((p || "").trim().toLowerCase()))
      .filter((p) => p && p.id !== c.id);
    parents.set(c.id, list);
  });

  const depth = new Map(concepts.map((c) => [c.id, 0]));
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

  const columns = new Map();
  concepts.forEach((c) => {
    const column = Math.min(depth.get(c.id) || 0, 5);
    if (!columns.has(column)) columns.set(column, []);
    columns.get(column).push(c);
  });

  const maxRows = Math.max(1, ...[...columns.values()].map((list) => list.length));
  const height = maxRows * (NODE_H + GAP_Y) - GAP_Y;
  const nodes = [];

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

  const position = new Map(nodes.map((n) => [n.concept.id, n]));
  const edges = [];
  concepts.forEach((c) => {
    (parents.get(c.id) || []).forEach((parent) => {
      const from = position.get(parent.id);
      const to = position.get(c.id);
      if (from && to) {
        edges.push({
          id: `${parent.id}-${c.id}`,
          from,
          to,
          weak: (parent.mastery_score || 0) < 50,
        });
      }
    });
  });

  const columnCount = Math.max(1, ...[...columns.keys()].map((k) => k + 1));
  return {
    nodes,
    edges,
    width: Math.max(columnCount * (NODE_W + GAP_X) - GAP_X, 300),
    height: Math.max(height, 160),
  };
}

export default function ConceptGraph({ concepts, patterns = [], selectedId, onSelect }) {
  const { nodes, edges, width, height } = useMemo(() => buildLayout(concepts), [concepts]);

  const patternCount = useMemo(() => {
    const map = new Map();
    patterns
      .filter((p) => p.status !== "resolved")
      .forEach((p) => {
        const key = (p.concept || "").trim().toLowerCase();
        map.set(key, (map.get(key) || 0) + 1);
      });
    return map;
  }, [patterns]);

  const connected = useMemo(() => {
    if (!selectedId) return null;
    const ids = new Set([selectedId]);
    edges.forEach((e) => {
      if (e.from.concept.id === selectedId) ids.add(e.to.concept.id);
      if (e.to.concept.id === selectedId) ids.add(e.from.concept.id);
    });
    return ids;
  }, [edges, selectedId]);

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
            <marker id="aha-edge" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="7" markerHeight="7" orient="auto">
              <path d="M 0 0 L 8 4 L 0 8 z" fill="currentColor" />
            </marker>
          </defs>

          {edges.map((edge) => {
            const x1 = edge.from.x + NODE_W;
            const y1 = edge.from.y + NODE_H / 2;
            const x2 = edge.to.x;
            const y2 = edge.to.y + NODE_H / 2;
            const mid = (x1 + x2) / 2;
            const highlight =
              selectedId && (edge.from.concept.id === selectedId || edge.to.concept.id === selectedId);
            return (
              <path
                key={edge.id}
                d={`M ${x1} ${y1} C ${mid} ${y1}, ${mid} ${y2}, ${x2} ${y2}`}
                fill="none"
                stroke={edge.weak ? "#F59E0B" : "#8B5CF6"}
                strokeWidth={highlight ? 2 : 1.2}
                strokeOpacity={highlight ? 0.95 : edge.weak ? 0.5 : 0.3}
                strokeDasharray={edge.weak ? "4 3" : undefined}
                markerEnd="url(#aha-edge)"
              />
            );
          })}

          {nodes.map((node) => {
            const concept = node.concept;
            const selected = concept.id === selectedId;
            const dim = connected && !connected.has(concept.id);
            const count = patternCount.get((concept.name || "").trim().toLowerCase()) || 0;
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
                style={{ cursor: "pointer", opacity: dim ? 0.5 : 1 }}
              >
                <rect
                  x={node.x}
                  y={node.y}
                  width={NODE_W}
                  height={NODE_H}
                  rx={12}
                  style={{
                    fill: "hsl(var(--card))",
                    stroke: selected ? "#8B5CF6" : "hsl(var(--border))",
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
                          : "#8B5CF6"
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
          <span className="h-px w-5 bg-[#8B5CF6]/60" /> prerequisite
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-px w-5 border-t border-dashed border-[#F59E0B]" /> weak prerequisite
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="grid h-3 w-3 place-items-center rounded-full bg-[#F59E0B] text-[7px] font-bold text-[#09090F]">
            n
          </span>
          open misconceptions
        </span>
      </div>
    </div>
  );
}