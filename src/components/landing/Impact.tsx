const FACTS = [
  {
    k: "Six",
    v: "phases in every learning session",
    d: "Diagnose, identify, rebuild, challenge, verify, track.",
  },
  {
    k: "Five",
    v: "explanation styles, rebuilt per student",
    d: "Simple, step-by-step, real-world, visual, analogy.",
  },
  { k: "Zero", v: "generic “try again” feedback", d: "Every diagnosis points at the step that broke." },
  { k: "One", v: "standard for mastery", d: "A transfer question answered independently." },
];

export default function Impact() {
  return (
    <section className="border-t border-border bg-secondary/40 px-4 py-20 sm:px-10 sm:py-24 lg:px-16">
      <div className="mx-auto w-full max-w-6xl">
        <div className="max-w-2xl">
          <p className="font-mono text-[10.5px] uppercase tracking-[0.18em] text-muted-foreground">
            Why it is different
          </p>
          <h2 className="mt-3 text-3xl font-medium tracking-[-0.03em] sm:text-4xl">
            A tutor that can show its work.
          </h2>
          <p className="mt-4 text-[15px] leading-relaxed text-muted-foreground">
            Most tools count what you completed. AHA keeps evidence of what changed in your head, and tells
            you where that evidence is thin.
          </p>
        </div>

        <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {FACTS.map((f) => (
            <div key={f.k} className="rounded-2xl border border-border bg-card p-6">
              <p className="text-3xl font-medium tracking-[-0.04em] text-gradient-violet">{f.k}</p>
              <p className="mt-3 text-[13.5px] font-medium leading-snug">{f.v}</p>
              <p className="mt-2 text-[12.5px] leading-relaxed text-muted-foreground">{f.d}</p>
            </div>
          ))}
        </div>

        <blockquote className="mt-10 rounded-2xl border border-border bg-card p-6 sm:p-8">
          <p className="max-w-3xl text-[16px] leading-relaxed tracking-[-0.01em] sm:text-[18px]">
            “A student arrives confused. AHA finds the one wrong turn, rebuilds from there, and then asks them
            to solve something new, alone. That answer is the proof.”
          </p>
          <footer className="mt-4 font-mono text-[10.5px] uppercase tracking-[0.16em] text-muted-foreground">
            The AHA principle
          </footer>
        </blockquote>
      </div>
    </section>
  );
}
