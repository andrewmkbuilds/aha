import { Link } from "@tanstack/react-router";
import { Network, Upload, Zap } from "lucide-react";

const ACTIONS = [
  {
    to: "/learn",
    search: {},
    icon: Zap,
    title: "Start learning",
    body: "Bring a concept you are stuck on.",
  },
  {
    to: "/learn",
    search: { upload: "1" },
    icon: Upload,
    title: "Upload notes",
    body: "Teach from your own material.",
  },
  {
    to: "/learn",
    search: { mode: "diagnostic" },
    icon: Network,
    title: "Diagnostic quiz",
    body: "Find the gaps before you revise.",
  },
  {
    to: "/knowledge-map",
    icon: Network,
    title: "Knowledge map",
    body: "See what is strong and what is weak.",
  },
];

export default function QuickActions() {
  return (
    <section className="rounded-2xl border border-border bg-card p-5">
      <h2 className="text-[15px] font-medium tracking-[-0.01em]">Quick actions</h2>
      <div className="mt-4 grid grid-cols-2 gap-2">
        {ACTIONS.map((a) => (
          <Link
            key={a.title}
            to={a.to}
            {...(a.search ? { search: a.search } : {})}
            className="group rounded-xl border border-border p-3 transition-colors hover:border-[#8B5CF6]/40 hover:bg-secondary/60"
          >
            <a.icon className="h-4 w-4 text-[#8B5CF6]" />
            <p className="mt-2.5 text-[12.5px] font-medium leading-tight">{a.title}</p>
            <p className="mt-1 text-[11px] leading-snug text-muted-foreground">{a.body}</p>
          </Link>
        ))}
      </div>
    </section>
  );
}