const STATUS = {
  mastered: { color: "#10B981", label: "Mastered" },
  almost: { color: "#22D3EE", label: "Almost mastered" },
  learning: { color: "#8B5CF6", label: "Learning" },
  weak: { color: "#F59E0B", label: "Needs improvement" },
  idle: { color: "#94A3B8", label: "Not started" },
} as const;

type DemoStatus = keyof typeof STATUS;

const NODES: ReadonlyArray<{ id: string; label: string; x: number; y: number; r: number; s: DemoStatus }> = [
  { id: "math", label: "Mathematics", x: 96, y: 210, r: 13, s: "learning" },
  { id: "alg", label: "Algebra", x: 248, y: 126, r: 9.5, s: "learning" },
  { id: "geo", label: "Geometry", x: 248, y: 302, r: 9.5, s: "weak" },
  { id: "lin", label: "Linear equations", x: 400, y: 72, r: 7.5, s: "almost" },
  { id: "fac", label: "Factorisation", x: 400, y: 180, r: 7.5, s: "weak" },
  { id: "ang", label: "Angles", x: 400, y: 292, r: 7.5, s: "mastered" },
  { id: "tri", label: "Triangles", x: 400, y: 372, r: 7.5, s: "idle" },
  { id: "inv", label: "Inverse operations", x: 572, y: 44, r: 6.5, s: "mastered" },
  { id: "sub", label: "Substitution", x: 572, y: 112, r: 6.5, s: "almost" },
  { id: "var", label: "Variables", x: 572, y: 176, r: 6.5, s: "mastered" },
  { id: "rule", label: "Angle rules", x: 572, y: 268, r: 6.5, s: "learning" },
  { id: "con", label: "Congruence", x: 572, y: 348, r: 6.5, s: "idle" },
];

const EDGES: ReadonlyArray<[string, string]> = [
  ["math", "alg"],
  ["math", "geo"],
  ["alg", "lin"],
  ["alg", "fac"],
  ["geo", "ang"],
  ["geo", "tri"],
  ["lin", "inv"],
  ["lin", "sub"],
  ["lin", "var"],
  ["ang", "rule"],
  ["tri", "con"],
];

const byId = Object.fromEntries(NODES.map((n) => [n.id, n]));

export default function KnowledgeMapDemo() {
  return (
    <section
      id="knowledge-map"
      className="relative border-t border-border bg-background px-4 py-20 sm:px-10 sm:py-24 lg:px-16"
    >
      <div className="mx-auto w-full max-w-6xl">
        <div className="grid gap-10 lg:grid-cols-[1fr_1.15fr] lg:items-center">
          <div>
            <p className="font-mono text-[10.5px] uppercase tracking-[0.18em] text-muted-foreground">
              Knowledge map
            </p>
            <h2 className="mt-3 text-3xl font-medium tracking-[-0.03em] sm:text-4xl">
              See what you know, and what is holding it up.
            </h2>
            <p className="mt-4 text-[15px] leading-relaxed text-muted-foreground">
              Subjects open into topics, topics into concepts, each with a status and the prerequisites
              underneath it. It is built from your own sessions, so it changes as you do.
            </p>

            <ul className="mt-8 space-y-3">
              {[
                "Every node links to the attempts behind its status.",
                "Weak concepts show the prerequisite that explains them.",
                "Start a session straight from any node.",
              ].map((t) => (
                <li key={t} className="flex gap-3 text-[13.5px] leading-relaxed text-muted-foreground">
                  <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-primary" />
                  {t}
                </li>
              ))}
            </ul>

            <div className="mt-8 flex flex-wrap gap-x-5 gap-y-2.5">
              {Object.entries(STATUS).map(([k, v]) => (
                <span key={k} className="inline-flex items-center gap-2 text-[11.5px] text-muted-foreground">
                  <span className="h-2 w-2 rounded-full" style={{ background: v.color }} />
                  {v.label}
                </span>
              ))}
            </div>
          </div>

          <div className="relative overflow-hidden rounded-3xl border border-border bg-card p-4">
            <div className="grid-lines absolute inset-0 opacity-40" aria-hidden="true" />
            <svg
              viewBox="0 0 660 420"
              className="relative w-full"
              role="img"
              aria-label="Illustration of a concept map"
            >
              <defs>
                <filter id="aha-node-glow" x="-200%" y="-200%" width="500%" height="500%">
                  <feGaussianBlur stdDeviation="5" result="b" />
                  <feMerge>
                    <feMergeNode in="b" />
                    <feMergeNode in="SourceGraphic" />
                  </feMerge>
                </filter>
              </defs>
              {EDGES.map(([a, b]) => {
                const from = byId[a];
                const to = byId[b];
                return (
                  <path
                    key={a + b}
                    d={`M ${from.x} ${from.y} C ${(from.x + to.x) / 2} ${from.y}, ${(from.x + to.x) / 2} ${to.y}, ${to.x} ${to.y}`}
                    fill="none"
                    stroke="currentColor"
                    className="text-border"
                    strokeWidth="1.2"
                  />
                );
              })}
              {NODES.map((n) => (
                <g key={n.id}>
                  <title>{`${n.label} — ${STATUS[n.s].label}`}</title>
                  <circle cx={n.x} cy={n.y} r={n.r + 7} fill={STATUS[n.s].color} opacity="0.1" />
                  <circle
                    cx={n.x}
                    cy={n.y}
                    r={n.r}
                    fill={STATUS[n.s].color}
                    filter={n.s === "mastered" || n.s === "almost" ? "url(#aha-node-glow)" : undefined}
                  />
                  <text
                    x={n.x}
                    y={n.y + n.r + 15}
                    textAnchor="middle"
                    className="fill-current text-foreground"
                    style={{ fontSize: n.r > 8 ? 12 : 11, fontWeight: n.r > 8 ? 500 : 400 }}
                  >
                    {n.label}
                  </text>
                </g>
              ))}
            </svg>
            <p className="relative mt-2 text-center font-mono text-[9.5px] uppercase tracking-[0.14em] text-muted-foreground">
              Illustration · your map is generated from your own sessions
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
