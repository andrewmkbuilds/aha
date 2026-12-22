import { typeCardTitle, typeLabel, typeLandingSection, typeSecondary } from "@/lib/ui";

const STEPS = [
  {
    n: "01",
    title: "Diagnose",
    body: "A few questions probe how you think, not what you memorised. Multiple choice, short answers, numbers.",
  },
  {
    n: "02",
    title: "Identify",
    body: "AHA names the exact step where your reasoning broke, in plain language, with your own answer as evidence.",
  },
  {
    n: "03",
    title: "Rebuild",
    body: "A new explanation written around your gap, in the style that fits you — then a question back to you.",
  },
  {
    n: "04",
    title: "Challenge",
    body: "Fresh problems on the same idea. Difficulty climbs with your accuracy. Hints are there when you want them.",
  },
  {
    n: "05",
    title: "Verify",
    body: "One transfer question in a context you have never seen. Answer it alone and the understanding is real.",
  },
  {
    n: "06",
    title: "Track",
    body: "Mastery updates only when the evidence is there. Your knowledge map and revision queue follow along.",
  },
];

export default function LearningCycle() {
  return (
    <section
      id="how-it-works"
      className="border-t border-border bg-background px-4 py-14 sm:px-10 sm:py-16 lg:px-16"
    >
      <div className="mx-auto w-full max-w-6xl">
        <div className="max-w-xl">
          <p className={typeLabel}>The cycle</p>
          <h2 className={`mt-2 ${typeLandingSection}`}>Six phases. Every session. No shortcuts.</h2>
          <p className={`mt-2.5 ${typeSecondary}`}>
            Finishing a session is not the same as understanding it. AHA runs the same evidence-first loop for
            every concept you bring it.
          </p>
        </div>

        <div className="mt-8 grid gap-px overflow-hidden rounded-2xl border border-border bg-border sm:grid-cols-2 lg:grid-cols-3">
          {STEPS.map((s) => (
            <div key={s.n} className="group relative bg-card p-5 transition-colors hover:bg-secondary/60">
              <div className="flex items-center gap-3">
                <span className="font-mono text-[11px] text-primary">{s.n}</span>
                <span className="h-px flex-1 bg-border transition-colors group-hover:bg-primary/40" />
              </div>
              <h3 className={`mt-3 ${typeCardTitle}`}>{s.title}</h3>
              <p className="mt-1.5 text-[13px] leading-relaxed text-muted-foreground">{s.body}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
