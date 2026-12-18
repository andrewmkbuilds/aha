import { useQuery } from "@tanstack/react-query";
import { Link, createFileRoute } from "@tanstack/react-router";
import { AlertCircle, Loader2, RefreshCw } from "lucide-react";
import { useEffect } from "react";
import LearnWorkspace from "@/components/learn/LearnWorkspace";
import SessionSetup from "@/components/learn/SessionSetup";
import { btnGhost } from "@/lib/ui";
import { ahaApi } from "@/services/ahaApi";

export interface LearnSearch {
  session?: string;
  subject?: string;
  concept?: string;
  upload?: string;
  mode?: string;
}

export const Route = createFileRoute("/_authed/learn")({
  validateSearch: (search: Record<string, unknown>): LearnSearch => ({
    session: typeof search.session === "string" ? search.session : undefined,
    subject: typeof search.subject === "string" ? search.subject : undefined,
    concept: typeof search.concept === "string" ? search.concept : undefined,
    upload:
      search.upload === "notes" || search.upload === "1" || search.upload === 1 || search.upload === true
        ? "notes"
        : undefined,
    mode: typeof search.mode === "string" ? search.mode : undefined,
  }),
  component: LearnPage,
});

function LearnPage() {
  const { session, subject, concept, upload, mode } = Route.useSearch();

  useEffect(() => {
    document.title = "Learn · AHA";
  }, []);

  if (session) return <SessionRunner sessionId={session} />;

  return (
    <SessionSetup
      initialSubject={subject}
      initialConcept={concept}
      openUpload={upload === "notes"}
      mode={mode}
    />
  );
}

function SessionRunner({ sessionId }: { sessionId: string }) {
  const { data, isLoading, isError, refetch, isFetching } = useQuery({
    queryKey: ["session", sessionId],
    queryFn: () => ahaApi.getSessionState({ sessionId }),
    retry: 1,
    staleTime: 0,
    refetchOnWindowFocus: false,
  });

  if (isLoading) {
    return (
      <div className="flex flex-col items-center justify-center rounded-2xl border border-border bg-card px-6 py-20 text-center">
        <Loader2 className="h-5 w-5 animate-spin text-primary" />
        <p className="mt-4 text-[13px] text-muted-foreground">Loading your session</p>
      </div>
    );
  }

  if (isError || !data) {
    return (
      <div className="rounded-2xl border border-destructive/30 bg-destructive/5 p-8 text-center">
        <AlertCircle className="mx-auto h-5 w-5 text-destructive" />
        <p className="mt-3 text-[13.5px] font-medium">This session could not be loaded</p>
        <p className="mt-1 text-[12px] text-muted-foreground">
          It may have been deleted, or it belongs to another account.
        </p>
        <div className="mt-5 flex flex-wrap items-center justify-center gap-2">
          <button type="button" onClick={() => void refetch()} disabled={isFetching} className={btnGhost}>
            <RefreshCw className="h-3.5 w-3.5" /> Try again
          </button>
          <Link to="/learn" search={{}} className={btnGhost}>
            Start a new session
          </Link>
        </div>
      </div>
    );
  }

  return <LearnWorkspace key={sessionId} initial={data} />;
}
