import { Link, createFileRoute } from "@tanstack/react-router";
import { Sparkles } from "lucide-react";
import { useEffect } from "react";
import PageHeader from "@/components/app/PageHeader";
import VisualWhiteboard from "@/components/visual/VisualWhiteboard";
import { btnGhost } from "@/lib/ui";

export const Route = createFileRoute("/_authed/whiteboard")({
  component: WhiteboardPage,
});

function WhiteboardPage() {
  useEffect(() => {
    document.title = "AI Visual Whiteboard · AHA";
  }, []);

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="AHA AI Visual Whiteboard"
        title="See step-by-step visuals — and sketch your own"
        description="Ask any question to generate a clickable visual proof, flowchart, or live diagram on the board, then draw your own explanation for instant visual AI feedback."
        actions={
          <Link to="/visual-lab" search={{}} className={`${btnGhost} h-9`}>
            <Sparkles className="h-3.5 w-3.5" /> Open Visual Lab
          </Link>
        }
      />
      <VisualWhiteboard />
    </div>
  );
}
