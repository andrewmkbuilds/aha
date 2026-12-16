import { useNavigate } from "@tanstack/react-router";
import { Loader2 } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { btnPrimary } from "@/lib/ui";
import { ahaApi } from "@/services/ahaApi";

export default function StartConceptButton({
  subject,
  concept,
  label = "Start session",
  className,
}: {
  subject: string;
  concept: string;
  label?: string;
  className?: string;
}) {
  const navigate = useNavigate();
  const [busy, setBusy] = useState(false);

  async function go() {
    setBusy(true);
    try {
      const res = await ahaApi.startSession({ subject, concept });
      await navigate({ to: "/learn", search: { session: res.session.id } });
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "AHA could not start that session.");
      setBusy(false);
    }
  }

  return (
    <button type="button" onClick={() => void go()} disabled={busy} className={className || btnPrimary}>
      {busy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : null}
      {busy ? "Building diagnostics" : label}
    </button>
  );
}
