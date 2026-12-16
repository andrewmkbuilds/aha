import { useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { startSession } from "@/lib/server-fns";
import { btnPrimary } from "@/lib/ui";

export default function StartConceptButton({ subject, concept, label = "Start session", className }) {
  const start = useServerFn(startSession);
  const navigate = useNavigate();
  const [busy, setBusy] = useState(false);

  async function go() {
    setBusy(true);
    try {
      const res = await start({ data: { subject, concept } });
      navigate({ to: "/learn", search: { session: res.session.id } });
    } catch (e) {
      toast.error(e?.message || "AHA could not start that session.");
      setBusy(false);
    }
  }

  return (
    <button type="button" onClick={go} disabled={busy} className={className || btnPrimary}>
      {busy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : null}
      {busy ? "Building diagnostics" : label}
    </button>
  );
}