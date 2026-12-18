import { Link } from "@tanstack/react-router";
import { Compass, Network, Upload, Zap } from "lucide-react";

export default function QuickActions() {
  return (
    <section className="rounded-2xl border border-border bg-card p-5">
      <h2 className="text-[15px] font-medium tracking-[-0.01em]">Quick actions</h2>
      <div className="mt-4 grid grid-cols-2 gap-2">
        <Link
          to="/learn"
          search={{}}
          className="group rounded-xl border border-border p-3 transition-colors hover:border-primary/40 hover:bg-secondary/60"
        >
          <Zap className="h-4 w-4 text-primary" />
          <p className="mt-2.5 text-[12.5px] font-medium leading-tight">Start learning</p>
          <p className="mt-1 text-[11px] leading-snug text-muted-foreground">
            Bring a concept you are stuck on.
          </p>
        </Link>
        <Link
          to="/learn"
          search={{ upload: "notes" }}
          className="group rounded-xl border border-border p-3 transition-colors hover:border-primary/40 hover:bg-secondary/60"
        >
          <Upload className="h-4 w-4 text-primary" />
          <p className="mt-2.5 text-[12.5px] font-medium leading-tight">Upload notes</p>
          <p className="mt-1 text-[11px] leading-snug text-muted-foreground">Teach from your own material.</p>
        </Link>
        <Link
          to="/learn"
          search={{ mode: "diagnostic" }}
          className="group rounded-xl border border-border p-3 transition-colors hover:border-primary/40 hover:bg-secondary/60"
        >
          <Compass className="h-4 w-4 text-primary" />
          <p className="mt-2.5 text-[12.5px] font-medium leading-tight">Diagnostic quiz</p>
          <p className="mt-1 text-[11px] leading-snug text-muted-foreground">
            Find the gaps before you revise.
          </p>
        </Link>
        <Link
          to="/knowledge-map"
          className="group rounded-xl border border-border p-3 transition-colors hover:border-primary/40 hover:bg-secondary/60"
        >
          <Network className="h-4 w-4 text-primary" />
          <p className="mt-2.5 text-[12.5px] font-medium leading-tight">Knowledge map</p>
          <p className="mt-1 text-[11px] leading-snug text-muted-foreground">
            See what is strong and what is weak.
          </p>
        </Link>
      </div>
    </section>
  );
}
