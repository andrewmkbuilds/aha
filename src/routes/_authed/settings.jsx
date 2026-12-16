import { useEffect, useState } from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { AlertCircle, Check, FileText, Loader2, LogOut, Moon, Sun, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { base44 } from "@/api/base44Client";
import { useAuth } from "@/lib/AuthContext";
import { useTheme } from "@/lib/theme";
import { GRADES, STYLES, SUBJECTS, formatDate, profileOf } from "@/lib/aha";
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
import { btnGhost, btnPrimary } from "@/lib/ui";

export const Route = createFileRoute("/_authed/settings")({
  head: () => ({ meta: [{ title: "Settings · AHA" }] }),
  component: SettingsPage,
});

function SettingsPage() {
  const { user, refresh, logout } = useAuth();
  const { theme, toggle } = useTheme();
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const profile = profileOf(user);

  const [firstName, setFirstName] = useState("");
  const [grade, setGrade] = useState("");
  const [subjects, setSubjects] = useState([]);
  const [style, setStyle] = useState("simple");
  const [goals, setGoals] = useState("");
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    setFirstName(profile.first_name || "");
    setGrade(profile.grade_level || "");
    setSubjects(profile.preferred_subjects || []);
    setStyle(profile.explanation_style || "simple");
    setGoals(profile.learning_goals || "");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.id, profile.first_name, profile.grade_level, profile.explanation_style, profile.learning_goals]);

  const materialsQ = useQuery({
    queryKey: ["materials"],
    queryFn: async () =>
      (await base44.entities.UploadedMaterial.list({ sort: "-created_date", limit: 50 })).items || [],
  });

  async function save() {
    setSaving(true);
    try {
      await base44.auth.updateMe({
        first_name: firstName.trim(),
        grade_level: grade,
        preferred_subjects: subjects,
        explanation_style: style,
        learning_goals: goals.trim(),
      });
      await refresh();
      toast.success("Profile updated");
    } catch {
      toast.error("We couldn't save your profile.");
    } finally {
      setSaving(false);
    }
  }

  async function removeMaterial(id) {
    try {
      await base44.entities.UploadedMaterial.delete(id);
      await materialsQ.refetch();
      toast.success("Material removed");
    } catch {
      toast.error("That file could not be removed.");
    }
  }

  async function deleteEverything() {
    setDeleting(true);
    try {
      await Promise.all([
        base44.entities.Concept.deleteMany({}),
        base44.entities.LearningSession.deleteMany({}),
        base44.entities.Question.deleteMany({}),
        base44.entities.Misconception.deleteMany({}),
        base44.entities.LearningProgress.deleteMany({}),
        base44.entities.UploadedMaterial.deleteMany({}),
      ]);
      await base44.auth.updateMe({
        first_name: "",
        grade_level: "",
        preferred_subjects: [],
        learning_goals: "",
        onboarded: false,
      });
      queryClient.clear();
      toast.success("Your AHA data was deleted");
      logout();
    } catch {
      toast.error("Not everything could be deleted. Please try again.");
      setDeleting(false);
    }
  }

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Settings"
        title="Your profile and preferences"
        description="These details change how AHA explains concepts and what it recommends next."
      />

      <section className="rounded-2xl border border-border bg-card p-5">
        <h2 className="text-[14.5px] font-medium">Profile</h2>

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
              className="mt-1.5 h-10 w-full rounded-xl border border-border bg-background px-3.5 text-[13px] outline-none focus:border-[#8B5CF6]"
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
              className="mt-1.5 h-10 w-full rounded-xl border border-border bg-background px-3 text-[13px] outline-none focus:border-[#8B5CF6]"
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
                      ? "border-[#8B5CF6] bg-[#8B5CF6]/10 font-medium"
                      : "border-border text-muted-foreground hover:border-[#8B5CF6]/40"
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
                className={`flex items-center justify-between rounded-lg border px-3 py-2 text-left transition-colors ${
                  style === s.key ? "border-[#8B5CF6] bg-[#8B5CF6]/8" : "border-border hover:border-[#8B5CF6]/40"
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
            className="mt-1.5 w-full resize-none rounded-xl border border-border bg-background p-3.5 text-[13px] leading-relaxed outline-none focus:border-[#8B5CF6]"
          />
        </div>

        <div className="mt-4 flex items-center gap-3">
          <button type="button" onClick={save} disabled={saving} className={btnPrimary}>
            {saving ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Check className="h-3.5 w-3.5" />}
            Save changes
          </button>
          <span className="text-[11px] text-muted-foreground">{user?.email}</span>
        </div>
      </section>

      <section className="rounded-2xl border border-border bg-card p-5">
        <h2 className="text-[14.5px] font-medium">Appearance</h2>
        <div className="mt-3 flex items-center justify-between">
          <p className="text-[12px] text-muted-foreground">
            Currently using {theme === "dark" ? "dark" : "light"} mode.
          </p>
          <button type="button" onClick={toggle} className={`${btnGhost} h-9 text-[12.5px]`}>
            {theme === "dark" ? <Sun className="h-3.5 w-3.5" /> : <Moon className="h-3.5 w-3.5" />}
            Switch to {theme === "dark" ? "light" : "dark"}
          </button>
        </div>
      </section>

      <section className="rounded-2xl border border-border bg-card p-5">
        <div className="flex items-center justify-between">
          <h2 className="text-[14.5px] font-medium">Uploaded materials</h2>
          <span className="text-[11px] text-muted-foreground">{(materialsQ.data || []).length} file(s)</span>
        </div>

        {materialsQ.isLoading ? (
          <div className="mt-3 h-14 skeleton rounded-xl bg-secondary" />
        ) : (materialsQ.data || []).length === 0 ? (
          <p className="mt-3 text-[12px] text-muted-foreground">
            No uploads yet. Add notes from the learning workspace and AHA will teach from them.
          </p>
        ) : (
          <div className="mt-3 space-y-1.5">
            {materialsQ.data.map((m) => (
              <div key={m.id} className="flex items-start justify-between gap-3 rounded-xl border border-border p-3">
                <div className="flex min-w-0 items-start gap-2.5">
                  <FileText className="mt-0.5 h-3.5 w-3.5 shrink-0 text-muted-foreground" />
                  <div className="min-w-0">
                    <p className="truncate text-[12.5px] font-medium">{m.title || m.file_name}</p>
                    <p className="mt-0.5 truncate text-[10.5px] text-muted-foreground">
                      {formatDate(m.created_date)} · {m.extraction_status}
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
                        AHA will no longer be able to teach from “{m.title || m.file_name}”. Sessions already
                        created from it are not affected.
                      </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                      <AlertDialogCancel>Keep it</AlertDialogCancel>
                      <AlertDialogAction onClick={() => removeMaterial(m.id)}>Delete</AlertDialogAction>
                    </AlertDialogFooter>
                  </AlertDialogContent>
                </AlertDialog>
              </div>
            ))}
          </div>
        )}
      </section>

      <section className="rounded-2xl border border-destructive/30 bg-destructive/5 p-5">
        <h2 className="text-[14.5px] font-medium text-destructive">Danger zone</h2>
        <p className="mt-1.5 max-w-xl text-[12px] leading-relaxed text-muted-foreground">
          Deleting removes every session, question, misconception, concept and uploaded file, and clears your
          profile. This cannot be undone.
        </p>
        <div className="mt-4 flex flex-wrap items-center gap-2">
          <AlertDialog>
            <AlertDialogTrigger asChild>
              <button
                type="button"
                className="inline-flex h-10 items-center gap-1.5 rounded-full bg-destructive px-4 text-[13px] font-semibold text-white transition-opacity hover:opacity-90"
              >
                <Trash2 className="h-3.5 w-3.5" /> Delete my data
              </button>
            </AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>Delete everything in AHA?</AlertDialogTitle>
                <AlertDialogDescription>
                  All learning records, your knowledge map, misconceptions and uploads will be permanently removed,
                  and your profile cleared. You will be signed out.
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>Cancel</AlertDialogCancel>
                <AlertDialogAction
                  onClick={deleteEverything}
                  className="bg-destructive text-white hover:bg-destructive/90"
                >
                  {deleting ? "Deleting…" : "Delete everything"}
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>

          <button type="button" onClick={() => logout()} className={`${btnGhost} h-10`}>
            <LogOut className="h-3.5 w-3.5" /> Sign out
          </button>
        </div>
        <p className="mt-3 flex items-start gap-2 text-[11px] text-muted-foreground">
          <AlertCircle className="mt-0.5 h-3 w-3 shrink-0" /> Your sign-in email is managed by AHA's account system
          and stays until you remove the account itself.
        </p>
      </section>

      <div className="flex justify-end">
        <button type="button" onClick={() => navigate({ to: "/dashboard" })} className="text-[11.5px] text-muted-foreground hover:text-foreground">
          Back to dashboard
        </button>
      </div>
    </div>
  );
}