import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Link, createFileRoute, useNavigate } from "@tanstack/react-router";
import {
  Check,
  Compass,
  FileText,
  Loader2,
  LogOut,
  Moon,
  ShieldCheck,
  Sun,
  Trash2,
  UserX,
} from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import PageHeader from "@/components/app/PageHeader";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { GRADES, STYLES, SUBJECTS, formatDate } from "@/lib/aha";
import { useAuth } from "@/lib/AuthContext";
import { clearOnboardingDraft } from "@/lib/onboardingDraft";
import { getSupabase } from "@/lib/supabase";
import { useTheme } from "@/lib/theme";
import { btnGhost, btnPrimary, typeCardTitle } from "@/lib/ui";
import { ApiError, ahaApi } from "@/services/ahaApi";
import { ahaDb } from "@/services/ahaDb";
import type { ExplanationStyle, UploadedMaterial } from "@/types/database";

export const Route = createFileRoute("/_authed/settings")({
  component: SettingsPage,
});

function SettingsPage() {
  const { user, refresh, logout } = useAuth();
  const { theme, toggle } = useTheme();
  const queryClient = useQueryClient();
  const navigate = useNavigate();

  const [firstName, setFirstName] = useState("");
  const [grade, setGrade] = useState("");
  const [subjects, setSubjects] = useState<string[]>([]);
  const [style, setStyle] = useState<ExplanationStyle>("simple");
  const [goals, setGoals] = useState("");
  const [saving, setSaving] = useState(false);
  const [wipeOpen, setWipeOpen] = useState(false);
  const [wiping, setWiping] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleteConfirm, setDeleteConfirm] = useState("");
  const [deletingAccount, setDeletingAccount] = useState(false);

  useEffect(() => {
    document.title = "Settings · AHA";
  }, []);

  useEffect(() => {
    if (!user) return;
    setFirstName(user.first_name || "");
    setGrade(user.grade_level || "");
    setSubjects(user.preferred_subjects || []);
    setStyle(user.explanation_style || "simple");
    setGoals(user.learning_goals || "");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.id, user?.first_name, user?.grade_level, user?.explanation_style, user?.learning_goals]);

  const materialsQ = useQuery({
    queryKey: ["materials"],
    queryFn: () => ahaDb.listMaterials(50),
  });

  async function save() {
    if (!user) return;
    setSaving(true);
    try {
      await ahaDb.upsertProfile(user.id, {
        first_name: firstName.trim(),
        grade_level: grade,
        preferred_subjects: subjects,
        explanation_style: style,
        learning_goals: goals.trim(),
      });
      await refresh();
      toast.success("Profile updated");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "We couldn't save your profile.");
    } finally {
      setSaving(false);
    }
  }

  async function removeMaterial(material: UploadedMaterial) {
    try {
      await ahaDb.deleteMaterial(material);
      await materialsQ.refetch();
      toast.success("Material removed");
    } catch {
      toast.error("That file could not be removed.");
    }
  }

  async function deleteLearningData() {
    setWiping(true);
    try {
      await ahaApi.deleteAllUserData();
      clearOnboardingDraft(user?.id);
      queryClient.clear();
      toast.success("Your AHA learning data was deleted");
      await logout();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Not everything could be deleted. Please try again.");
      setWiping(false);
    }
  }

  async function deleteAccountPermanently() {
    if (deleteConfirm.trim() !== "DELETE") return;
    setDeletingAccount(true);
    try {
      await ahaApi.deleteAccount();
      clearOnboardingDraft(user?.id);
      queryClient.clear();
      toast.success("Your AHA account was permanently deleted");
      await logout();
    } catch (e) {
      if (e instanceof ApiError && e.status === 401) {
        const { error: userErr } = await getSupabase().auth.getUser();
        if (userErr) {
          queryClient.clear();
          toast.success("Your AHA account was permanently deleted");
          await logout();
          return;
        }
      }
      toast.error(e instanceof Error ? e.message : "Your account could not be deleted. Please try again.");
      setDeletingAccount(false);
    }
  }

  const materials = materialsQ.data ?? [];

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Settings"
        title="Your profile and preferences"
        description="These details change how AHA explains concepts and what it recommends next."
      />

      <section className="rounded-2xl border border-border bg-card p-5">
        <h2 className={typeCardTitle}>Profile</h2>

        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="first" className="text-[12px] font-medium">
              First name
            </label>
            <input
              id="first"
              value={firstName}
              onChange={(e) => setFirstName(e.target.value)}
              maxLength={40}
              className="mt-1.5 h-10 w-full rounded-xl border border-border bg-background px-3.5 text-[13px] outline-none focus:border-primary"
            />
          </div>
          <div>
            <label htmlFor="grade" className="text-[12px] font-medium">
              Grade level
            </label>
            <select
              id="grade"
              value={grade}
              onChange={(e) => setGrade(e.target.value)}
              className="mt-1.5 h-10 w-full rounded-xl border border-border bg-background px-3 text-[13px] outline-none focus:border-primary"
            >
              <option value="">Not set</option>
              {GRADES.map((g) => (
                <option key={g} value={g}>
                  {g}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="mt-4">
          <p className="text-[12px] font-medium">Preferred subjects</p>
          <div className="mt-1.5 flex flex-wrap gap-1.5">
            {SUBJECTS.map((s) => {
              const on = subjects.includes(s);
              return (
                <button
                  key={s}
                  type="button"
                  onClick={() =>
                    setSubjects((prev) =>
                      prev.includes(s) ? prev.filter((x) => x !== s) : prev.length >= 6 ? prev : [...prev, s],
                    )
                  }
                  className={`rounded-full border px-2.5 py-1 text-[11.5px] transition-colors ${
                    on
                      ? "border-primary bg-primary/10 font-medium text-foreground"
                      : "border-border text-muted-foreground hover:border-primary/40 hover:text-foreground"
                  }`}
                >
                  {s}
                </button>
              );
            })}
          </div>
        </div>

        <div className="mt-4">
          <p className="text-[12px] font-medium">Explanation style</p>
          <div className="mt-1.5 grid gap-1.5 sm:grid-cols-2">
            {STYLES.map((s) => (
              <button
                key={s.key}
                type="button"
                onClick={() => setStyle(s.key)}
                className={`flex items-center justify-between gap-2 rounded-lg border px-3 py-2 text-left text-foreground transition-colors ${
                  style === s.key ? "border-primary bg-primary/10" : "border-border hover:border-primary/40"
                }`}
              >
                <span className="text-[12px]">{s.label}</span>
                <span className="text-[10.5px] text-muted-foreground">{s.hint}</span>
              </button>
            ))}
          </div>
        </div>

        <div className="mt-4">
          <label htmlFor="goals" className="text-[12px] font-medium">
            Learning goals
          </label>
          <textarea
            id="goals"
            value={goals}
            onChange={(e) => setGoals(e.target.value)}
            rows={3}
            maxLength={400}
            className="mt-1.5 w-full resize-none rounded-xl border border-border bg-background p-3.5 text-[13px] leading-relaxed outline-none focus:border-primary"
          />
        </div>

        <div className="mt-4 flex flex-wrap items-center gap-3">
          <button type="button" onClick={() => void save()} disabled={saving} className={btnPrimary}>
            {saving ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Check className="h-3.5 w-3.5" />}
            Save changes
          </button>
          <span className="text-[11px] text-muted-foreground">{user?.email}</span>
        </div>
      </section>

      <section className="rounded-2xl border border-border bg-card p-5">
        <h2 className={typeCardTitle}>Appearance</h2>
        <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
          <p className="text-[12.5px] text-muted-foreground">
            Currently using {theme === "dark" ? "dark" : "light"} mode.
          </p>
          <button type="button" onClick={toggle} className={`${btnGhost} h-9 text-[12.5px]`}>
            {theme === "dark" ? <Sun className="h-3.5 w-3.5" /> : <Moon className="h-3.5 w-3.5" />}
            Switch to {theme === "dark" ? "light" : "dark"}
          </button>
        </div>
      </section>

      <section className="rounded-2xl border border-border bg-card p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className={typeCardTitle}>Onboarding walkthrough</h2>
            <p className="mt-1 text-[12.5px] text-muted-foreground">
              Revisit the 6-step product tour and quick concept check anytime without resetting your progress.
            </p>
          </div>
          <Link to="/onboarding" search={{ replay: true }} className={`${btnGhost} h-9 text-[12.5px]`}>
            <Compass className="h-3.5 w-3.5 text-primary" />
            Replay onboarding walkthrough
          </Link>
        </div>
      </section>

      <section className="rounded-2xl border border-border bg-card p-5">
        <div className="flex items-center justify-between">
          <h2 className={typeCardTitle}>Uploaded materials</h2>
          <span className="text-[11px] text-muted-foreground">
            {materials.length} {materials.length === 1 ? "file" : "files"}
          </span>
        </div>

        {materialsQ.isLoading ? (
          <div className="mt-3 h-14 skeleton rounded-xl bg-secondary" />
        ) : materials.length === 0 ? (
          <p className="mt-3 text-[12px] text-muted-foreground">
            No uploads yet. Add notes from the learning workspace and AHA will teach from them.
          </p>
        ) : (
          <div className="mt-3 space-y-1.5">
            {materials.map((m) => (
              <div
                key={m.id}
                className="flex items-start justify-between gap-3 rounded-xl border border-border p-3"
              >
                <div className="flex min-w-0 items-start gap-2.5">
                  <FileText className="mt-0.5 h-3.5 w-3.5 shrink-0 text-muted-foreground" />
                  <div className="min-w-0">
                    <p className="truncate text-[12.5px] font-medium">{m.title || m.file_name}</p>
                    <p className="mt-0.5 truncate text-[10.5px] text-muted-foreground">
                      {formatDate(m.created_at)} · {m.extraction_status}
                    </p>
                  </div>
                </div>
                <AlertDialog>
                  <AlertDialogTrigger asChild>
                    <button
                      type="button"
                      aria-label="Delete material"
                      className="grid h-7 w-7 shrink-0 place-items-center rounded-lg text-muted-foreground transition-colors hover:bg-destructive/10 hover:text-destructive"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </AlertDialogTrigger>
                  <AlertDialogContent>
                    <AlertDialogHeader>
                      <AlertDialogTitle>Delete this material?</AlertDialogTitle>
                      <AlertDialogDescription>
                        AHA will no longer be able to teach from &ldquo;{m.title || m.file_name}&rdquo;.
                        Sessions already created from it are not affected.
                      </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                      <AlertDialogCancel>Keep it</AlertDialogCancel>
                      <AlertDialogAction onClick={() => void removeMaterial(m)}>Delete</AlertDialogAction>
                    </AlertDialogFooter>
                  </AlertDialogContent>
                </AlertDialog>
              </div>
            ))}
          </div>
        )}
      </section>

      <section className="rounded-2xl border border-border bg-card p-5">
        <div className="flex items-center gap-2">
          <ShieldCheck className="h-4 w-4 text-primary" aria-hidden="true" />
          <h2 className={typeCardTitle}>Privacy &amp; consent</h2>
        </div>
        {user?.accepted_terms_at ? (
          <dl className="mt-3 grid gap-3 text-[12px] sm:grid-cols-2">
            <div>
              <dt className="font-mono text-[9.5px] uppercase tracking-[0.14em] text-muted-foreground">
                Terms accepted
              </dt>
              <dd className="mt-1 text-foreground">
                {formatDate(user.accepted_terms_at)}{" "}
                {user.accepted_terms_version && (
                  <span className="font-mono text-[10.5px] text-muted-foreground">
                    ({user.accepted_terms_version})
                  </span>
                )}
              </dd>
            </div>
            <div>
              <dt className="font-mono text-[9.5px] uppercase tracking-[0.14em] text-muted-foreground">
                Privacy Policy accepted
              </dt>
              <dd className="mt-1 text-foreground">
                {formatDate(user.accepted_privacy_at)}{" "}
                {user.accepted_privacy_version && (
                  <span className="font-mono text-[10.5px] text-muted-foreground">
                    ({user.accepted_privacy_version})
                  </span>
                )}
              </dd>
            </div>
            <div>
              <dt className="font-mono text-[9.5px] uppercase tracking-[0.14em] text-muted-foreground">
                Age bracket
              </dt>
              <dd className="mt-1 text-foreground">
                {user.age_bracket === "13_to_17"
                  ? "13–17"
                  : user.age_bracket === "18_plus"
                    ? "18+"
                    : "Not recorded"}
              </dd>
            </div>
            {user.age_bracket === "13_to_17" && (
              <div>
                <dt className="font-mono text-[9.5px] uppercase tracking-[0.14em] text-muted-foreground">
                  Parent / guardian permission
                </dt>
                <dd className="mt-1 text-foreground">
                  {user.parental_consent_attested ? "Self-attested" : "Not recorded"}
                  {user.guardian_email ? (
                    <span className="block break-all text-[11px] text-muted-foreground">
                      {user.guardian_email}
                    </span>
                  ) : null}
                </dd>
              </div>
            )}
          </dl>
        ) : (
          <p className="mt-2.5 text-[12px] leading-relaxed text-muted-foreground">
            This account was created before in-app policy version recording was added. You can review the
            current{" "}
            <Link to="/privacy" className="text-primary underline-offset-4 hover:underline">
              Privacy Policy
            </Link>{" "}
            and{" "}
            <Link to="/terms" className="text-primary underline-offset-4 hover:underline">
              Terms of Service
            </Link>{" "}
            below.
          </p>
        )}
      </section>

      <section className="rounded-2xl border border-destructive/30 bg-destructive/5 p-5">
        <h2 className={`${typeCardTitle} text-destructive`}>Danger zone</h2>
        <div className="mt-3 space-y-3">
          <div className="flex flex-col justify-between gap-3 rounded-xl border border-destructive/20 bg-card/70 p-4 sm:flex-row sm:items-center">
            <div className="min-w-0">
              <p className="text-[13px] font-medium text-foreground">Delete learning data</p>
              <p className="mt-1 max-w-xl text-[12px] leading-relaxed text-muted-foreground">
                Removes every session, question, misconception, concept, explanation, genome snapshot, and all
                uploaded files (including any interrupted uploads), and resets your learning profile. Keeps
                your sign-in account and policy consent record.
              </p>
            </div>
            <AlertDialog open={wipeOpen} onOpenChange={(open) => !wiping && setWipeOpen(open)}>
              <AlertDialogTrigger asChild>
                <button
                  type="button"
                  disabled={wiping || deletingAccount}
                  className="inline-flex h-10 shrink-0 items-center justify-center gap-1.5 rounded-full border border-destructive/40 bg-background px-4 text-[12.5px] font-medium text-destructive transition-colors hover:bg-destructive/10 disabled:opacity-50"
                >
                  <Trash2 className="h-3.5 w-3.5" /> Delete learning data
                </button>
              </AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>Delete all learning data?</AlertDialogTitle>
                  <AlertDialogDescription>
                    Every session, question, answer key, misconception, knowledge map concept, explanation,
                    genome snapshot, and uploaded file (including any interrupted uploads) will be permanently
                    removed, and your profile reset. Your login account and consent record stay active, and
                    you will be signed out.
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel disabled={wiping}>Cancel</AlertDialogCancel>
                  <AlertDialogAction
                    disabled={wiping}
                    onClick={(e) => {
                      e.preventDefault();
                      void deleteLearningData();
                    }}
                    className="bg-destructive text-white hover:bg-destructive/90"
                  >
                    {wiping ? "Deleting…" : "Delete learning data"}
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          </div>

          <div className="flex flex-col justify-between gap-3 rounded-xl border border-destructive/30 bg-card/70 p-4 sm:flex-row sm:items-center">
            <div className="min-w-0">
              <p className="text-[13px] font-medium text-foreground">Delete account permanently</p>
              <p className="mt-1 max-w-xl text-[12px] leading-relaxed text-muted-foreground">
                Permanently deletes all learning data, all uploaded files, your profile, your policy consent
                records, and your Supabase Auth login identity (email/password and any linked Google sign-in).
                This cannot be undone.
              </p>
            </div>
            <AlertDialog
              open={deleteOpen}
              onOpenChange={(open) => {
                if (deletingAccount) return;
                setDeleteOpen(open);
                if (!open) setDeleteConfirm("");
              }}
            >
              <AlertDialogTrigger asChild>
                <button
                  type="button"
                  disabled={wiping || deletingAccount}
                  className="inline-flex h-10 shrink-0 items-center justify-center gap-1.5 rounded-full bg-destructive px-4 text-[12.5px] font-semibold text-white transition-opacity hover:opacity-90 disabled:opacity-50"
                >
                  <UserX className="h-3.5 w-3.5" /> Delete account
                </button>
              </AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>Permanently delete your AHA account?</AlertDialogTitle>
                  <AlertDialogDescription>
                    This permanently removes your login account ({user?.email || "current account"}), profile,
                    policy consent records, every learning record, and every uploaded file. Routine
                    infrastructure logs and backups are cycled out on each provider&apos;s own schedule.
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <div className="space-y-1.5">
                  <label htmlFor="confirm-delete-account" className="text-[12px] font-medium text-foreground">
                    Type <span className="font-mono text-destructive">DELETE</span> to confirm
                  </label>
                  <input
                    id="confirm-delete-account"
                    value={deleteConfirm}
                    onChange={(e) => setDeleteConfirm(e.target.value)}
                    disabled={deletingAccount}
                    autoComplete="off"
                    placeholder="DELETE"
                    className="h-10 w-full rounded-xl border border-border bg-background px-3.5 font-mono text-[13px] outline-none focus:border-destructive"
                  />
                </div>
                <AlertDialogFooter>
                  <AlertDialogCancel disabled={deletingAccount}>Cancel</AlertDialogCancel>
                  <AlertDialogAction
                    disabled={deletingAccount || deleteConfirm.trim() !== "DELETE"}
                    onClick={(e) => {
                      e.preventDefault();
                      void deleteAccountPermanently();
                    }}
                    className="bg-destructive text-white hover:bg-destructive/90 disabled:opacity-45"
                  >
                    {deletingAccount ? "Deleting account…" : "Permanently delete account"}
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          </div>
        </div>

        <div className="mt-4 flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={wiping || deletingAccount}
            onClick={() => void logout()}
            className={`${btnGhost} h-10`}
          >
            <LogOut className="h-3.5 w-3.5" /> Sign out
          </button>
        </div>
      </section>

      <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
        <nav aria-label="Legal" className="flex items-center gap-3 text-[11.5px] text-muted-foreground">
          <Link to="/privacy" className="transition-colors hover:text-foreground">
            Privacy Policy
          </Link>
          <span aria-hidden="true" className="text-border">
            ·
          </span>
          <Link to="/terms" className="transition-colors hover:text-foreground">
            Terms of Service
          </Link>
        </nav>
        <button
          type="button"
          onClick={() => void navigate({ to: "/dashboard" })}
          className="text-[11.5px] text-muted-foreground hover:text-foreground"
        >
          Back to dashboard
        </button>
      </div>
    </div>
  );
}
