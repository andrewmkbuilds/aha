import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Link, createFileRoute } from "@tanstack/react-router";
import {
  AlertCircle,
  AlertTriangle,
  ArrowRight,
  Copy,
  GraduationCap,
  Loader2,
  Lock,
  Plus,
  Users,
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { toast } from "sonner";
import PageHeader from "@/components/app/PageHeader";
import { GRADES, SUBJECTS } from "@/lib/aha";
import { useAuth } from "@/lib/AuthContext";
import { btnGhost, btnPrimary } from "@/lib/ui";
import { ahaApi } from "@/services/ahaApi";
import { ahaDb } from "@/services/ahaDb";

export const Route = createFileRoute("/_authed/teacher")({
  component: TeacherHubPage,
});

function TeacherHubPage() {
  const { user } = useAuth();
  const queryClient = useQueryClient();

  useEffect(() => {
    document.title = "Teacher Hub · AHA";
  }, []);

  const roomsQ = useQuery({
    queryKey: ["classrooms", user?.id],
    enabled: Boolean(user?.id),
    queryFn: () => ahaDb.listClassrooms(user!.id),
  });

  const teaching = useMemo(() => roomsQ.data?.teaching ?? [], [roomsQ.data?.teaching]);
  const enrolled = roomsQ.data?.enrolled ?? [];

  const [selectedRoomId, setSelectedRoomId] = useState<string>("");
  const [roleView, setRoleView] = useState<"educator" | "student">("educator");

  // Create classroom form
  const [roomName, setRoomName] = useState("");
  const [roomSubject, setRoomSubject] = useState<string>(SUBJECTS[1]);
  const [roomGrade, setRoomGrade] = useState<string>(GRADES[2]);
  const [roomDesc, setRoomDesc] = useState("");

  // Student join code
  const [joinCode, setJoinCode] = useState("");

  // Assignment form
  const [asTitle, setAsTitle] = useState("");
  const [asConcept, setAsConcept] = useState("");
  const [asType, setAsType] = useState<"learn" | "explain" | "exam">("learn");
  const [asDue, setAsDue] = useState("");

  useEffect(() => {
    if (!selectedRoomId && teaching.length > 0) {
      setSelectedRoomId(teaching[0].id);
    }
  }, [teaching, selectedRoomId]);

  const intelQ = useQuery({
    queryKey: ["classroom-intel", selectedRoomId],
    enabled: Boolean(selectedRoomId && roleView === "educator"),
    queryFn: () => ahaApi.getClassroomIntelligence({ classroomId: selectedRoomId }),
  });

  const createRoomM = useMutation({
    mutationFn: () =>
      ahaApi.createClassroom({
        name: roomName.trim(),
        subject: roomSubject,
        grade_level: roomGrade,
        description: roomDesc.trim(),
      }),
    onSuccess: ({ classroom }) => {
      setRoomName("");
      setRoomDesc("");
      setSelectedRoomId(classroom.id);
      void queryClient.invalidateQueries({ queryKey: ["classrooms"] });
      toast.success(`Classroom created! Join code: ${classroom.join_code}`);
    },
  });

  const joinRoomM = useMutation({
    mutationFn: () => ahaApi.joinClassroom({ joinCode: joinCode.trim() }),
    onSuccess: ({ classroom }) => {
      setJoinCode("");
      void queryClient.invalidateQueries({ queryKey: ["classrooms"] });
      toast.success(`Joined ${classroom.name}`);
    },
  });

  const createAssignM = useMutation({
    mutationFn: () =>
      ahaApi.createAssignment({
        classroomId: selectedRoomId,
        title: asTitle.trim(),
        subject: intelQ.data?.classroom.subject || roomSubject,
        concept: asConcept.trim(),
        activityType: asType,
        dueDate: asDue || null,
      }),
    onSuccess: () => {
      setAsTitle("");
      setAsConcept("");
      setAsDue("");
      void queryClient.invalidateQueries({ queryKey: ["classroom-intel", selectedRoomId] });
      toast.success("Assignment published to classroom.");
    },
  });

  const activeIntel = intelQ.data?.intelligence;
  const activeRoom = intelQ.data?.classroom;
  const activeAssignments = intelQ.data?.assignments ?? [];

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="AHA AI Teacher Dashboard"
        title="Anonymized classroom intelligence"
        description="Create classrooms, assign concepts, and spot class-wide misconception hotspots without ever exposing private individual student records."
        actions={
          <div className="flex rounded-full border border-border bg-card p-1">
            {(
              [
                { key: "educator", label: "Educator view" },
                { key: "student", label: "Join as student" },
              ] as const
            ).map((t) => (
              <button
                key={t.key}
                type="button"
                onClick={() => setRoleView(t.key)}
                className={`rounded-full px-3 py-1 text-[11.5px] transition-colors ${
                  roleView === t.key ? "bg-primary font-medium text-white" : "text-muted-foreground hover:text-foreground"
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
        }
      />

      {/* Privacy Guarantee Notice */}
      <div className="flex items-start gap-2.5 rounded-2xl border border-emerald-500/25 bg-emerald-500/[0.05] px-4 py-3 text-[12px] text-muted-foreground">
        <Lock className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
        <p>
          <strong className="font-medium text-foreground">Student privacy protected at database level:</strong>{" "}
          Classroom intelligence aggregates mastery distributions and misconception frequencies server-side.
          Teachers never gain access to individual student profiles, private notes, or verbatim personal answers.
        </p>
      </div>

      {roleView === "student" ? (
        <div className="grid gap-4 lg:grid-cols-2">
          <section className="rounded-2xl border border-border bg-card p-5">
            <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-primary">
              Join a classroom
            </p>
            <p className="mt-1 text-[12px] text-muted-foreground">
              Enter your teacher&apos;s 6-character join code to receive class assignments and contribute anonymized
              aggregate insights.
            </p>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!joinCode.trim() || joinRoomM.isPending) return;
                joinRoomM.mutate();
              }}
              className="mt-4 flex gap-2"
            >
              <input
                value={joinCode}
                onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
                placeholder="e.g. PHY3H8"
                maxLength={12}
                className="h-10 flex-1 rounded-xl border border-border bg-background px-3.5 font-mono text-[13px] uppercase tracking-[0.14em]"
              />
              <button type="submit" disabled={!joinCode.trim() || joinRoomM.isPending} className={btnPrimary}>
                {joinRoomM.isPending ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : "Join"}
              </button>
            </form>
            {joinRoomM.isError && (
              <p role="alert" className="mt-2.5 text-[12px] text-destructive">
                {joinRoomM.error instanceof Error ? joinRoomM.error.message : "Could not join classroom."}
              </p>
            )}
          </section>

          <section className="rounded-2xl border border-border bg-card p-5">
            <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-muted-foreground">
              Your enrolled classrooms ({enrolled.length})
            </p>
            <div className="mt-3 space-y-2">
              {enrolled.length === 0 ? (
                <p className="text-[12px] text-muted-foreground">You haven&apos;t joined any classrooms yet.</p>
              ) : (
                enrolled.map((room) => (
                  <div key={room.id} className="rounded-xl border border-border p-3.5">
                    <p className="text-[13px] font-medium">{room.name}</p>
                    <p className="mt-0.5 text-[11.5px] text-muted-foreground">
                      {room.subject} · {room.grade_level}
                    </p>
                  </div>
                ))
              )}
            </div>
          </section>
        </div>
      ) : (
        <div className="grid gap-4 lg:grid-cols-[270px_1fr]">
          {/* Classroom List & Creator */}
          <div className="space-y-4">
            <section className="rounded-2xl border border-border bg-card p-4">
              <p className="font-mono text-[9.5px] uppercase tracking-[0.14em] text-muted-foreground">
                Your classrooms ({teaching.length})
              </p>
              <div className="mt-2.5 space-y-1.5">
                {teaching.length === 0 ? (
                  <p className="text-[12px] text-muted-foreground">Create your first classroom below.</p>
                ) : (
                  teaching.map((room) => (
                    <button
                      key={room.id}
                      type="button"
                      onClick={() => setSelectedRoomId(room.id)}
                      className={`w-full rounded-xl border p-3 text-left transition-colors ${
                        selectedRoomId === room.id
                          ? "border-primary bg-primary/10"
                          : "border-border hover:border-primary/40"
                      }`}
                    >
                      <p className="truncate text-[12.5px] font-medium">{room.name}</p>
                      <p className="mt-0.5 flex items-center justify-between text-[10.5px] text-muted-foreground">
                        <span>{room.subject}</span>
                        <span className="font-mono">{room.join_code}</span>
                      </p>
                    </button>
                  ))
                )}
              </div>
            </section>

            <section className="rounded-2xl border border-border bg-card p-4 space-y-2.5">
              <p className="font-mono text-[9.5px] uppercase tracking-[0.14em] text-primary">
                Create classroom
              </p>
              <input
                value={roomName}
                onChange={(e) => setRoomName(e.target.value)}
                placeholder="Classroom name (e.g. Period 2 Physics)"
                className="h-9 w-full rounded-xl border border-border bg-background px-3 text-[12.5px]"
              />
              <select
                value={roomSubject}
                onChange={(e) => setRoomSubject(e.target.value)}
                className="h-9 w-full rounded-xl border border-border bg-background px-2.5 text-[12.5px]"
              >
                {SUBJECTS.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
              <select
                value={roomGrade}
                onChange={(e) => setRoomGrade(e.target.value)}
                className="h-9 w-full rounded-xl border border-border bg-background px-2.5 text-[12.5px]"
              >
                {GRADES.map((g) => (
                  <option key={g} value={g}>
                    {g}
                  </option>
                ))}
              </select>
              <button
                type="button"
                disabled={!roomName.trim() || createRoomM.isPending}
                onClick={() => createRoomM.mutate()}
                className={`${btnPrimary} h-9 w-full justify-center`}
              >
                {createRoomM.isPending ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Plus className="h-3.5 w-3.5" />}
                Create classroom
              </button>
            </section>
          </div>

          {/* Anonymized Classroom Intelligence */}
          <div className="space-y-4">
            {!selectedRoomId || !activeRoom || !activeIntel ? (
              <div className="rounded-2xl border border-border bg-card p-10 text-center">
                <GraduationCap className="mx-auto h-6 w-6 text-muted-foreground" />
                <p className="mt-2.5 text-[14px] font-medium">Select or create a classroom</p>
                <p className="mt-1 text-[12px] text-muted-foreground">
                  Invite students with the classroom join code to view anonymized class-level understanding.
                </p>
              </div>
            ) : (
              <>
                <section className="rounded-2xl border border-border bg-card p-5">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-primary">
                        {activeRoom.subject} · {activeRoom.grade_level} · Anonymized Cohort View
                      </p>
                      <h2 className="mt-1 text-[17px] font-medium leading-[1.25] tracking-[-0.02em] sm:text-[19px]">
                        {activeRoom.name}
                      </h2>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        void navigator.clipboard?.writeText(activeRoom.join_code);
                        toast.success(`Copied join code ${activeRoom.join_code}`);
                      }}
                      className={btnGhost}
                    >
                      <Copy className="h-3.5 w-3.5" /> Code: <strong className="font-mono">{activeRoom.join_code}</strong>
                    </button>
                  </div>

                  {activeIntel.smallCohortNotice && (
                    <p className="mt-3 flex items-center gap-2 rounded-xl border border-border bg-secondary/40 px-3 py-2 text-[11.5px] text-muted-foreground">
                      <AlertCircle className="h-3.5 w-3.5 shrink-0 text-primary" /> {activeIntel.smallCohortNotice}
                    </p>
                  )}

                  <div className="mt-4 grid grid-cols-3 gap-3">
                    <div className="rounded-xl border border-border bg-background/60 p-3.5">
                      <p className="flex items-center gap-1 font-mono text-[9.5px] uppercase text-muted-foreground">
                        <Users className="h-3 w-3" /> Enrolled
                      </p>
                      <p className="mt-1.5 text-[22px] font-medium tnum">{activeIntel.enrolledStudents}</p>
                    </div>
                    <div className="rounded-xl border border-border bg-background/60 p-3.5">
                      <p className="font-mono text-[9.5px] uppercase text-muted-foreground">Active learners</p>
                      <p className="mt-1.5 text-[22px] font-medium text-emerald-500 tnum">
                        {activeIntel.activeStudents}
                      </p>
                    </div>
                    <div className="rounded-xl border border-border bg-background/60 p-3.5">
                      <p className="font-mono text-[9.5px] uppercase text-muted-foreground">Class avg mastery</p>
                      <p className="mt-1.5 text-[22px] font-medium text-primary tnum">
                        {activeIntel.averageMastery !== null ? `${activeIntel.averageMastery}%` : "—"}
                      </p>
                    </div>
                  </div>
                </section>

                {/* Charts: Mastery Distribution + Progress Over Time */}
                <div className="grid gap-4 md:grid-cols-2">
                  <section className="rounded-2xl border border-border bg-card p-5">
                    <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-muted-foreground">
                      Class mastery distribution
                    </p>
                    <div className="mt-3 h-[200px] w-full">
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={activeIntel.masteryDistribution} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
                          <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" opacity={0.5} />
                          <XAxis
                            dataKey="bucket"
                            interval={0}
                            tickFormatter={(v: string) => v.split(" (")[0]}
                            tick={{ fontSize: 10, fill: "hsl(var(--muted-foreground))" }}
                          />
                          <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))" }} />
                          <Tooltip
                            contentStyle={{
                              background: "hsl(var(--card))",
                              border: "1px solid hsl(var(--border))",
                              borderRadius: 12,
                              fontSize: 11.5,
                            }}
                          />
                          <Bar dataKey="count" name="Concept records" fill="#8B5CF6" radius={[6, 6, 0, 0]} />
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                  </section>

                  <section className="rounded-2xl border border-border bg-card p-5">
                    <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-muted-foreground">
                      Class understanding trend
                    </p>
                    <div className="mt-3 h-[200px] w-full">
                      {activeIntel.progressTrend.length >= 2 ? (
                        <ResponsiveContainer width="100%" height="100%">
                          <LineChart data={activeIntel.progressTrend} margin={{ top: 8, right: 12, left: -16, bottom: 0 }}>
                            <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" opacity={0.5} />
                            <XAxis dataKey="label" tick={{ fontSize: 10.5, fill: "hsl(var(--muted-foreground))" }} />
                            <YAxis domain={[0, 100]} unit="%" tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))" }} />
                            <Tooltip
                              contentStyle={{
                                background: "hsl(var(--card))",
                                border: "1px solid hsl(var(--border))",
                                borderRadius: 12,
                                fontSize: 11.5,
                              }}
                            />
                            <Line type="monotone" dataKey="averageMastery" name="Avg mastery %" stroke="#10B981" strokeWidth={2.2} dot={{ r: 3 }} />
                          </LineChart>
                        </ResponsiveContainer>
                      ) : (
                        <div className="grid h-full place-items-center text-[12px] text-muted-foreground">
                          Trend appears once students complete multiple sessions.
                        </div>
                      )}
                    </div>
                  </section>
                </div>

                {/* Misunderstood Concepts & Misconception Hotspots */}
                <div className="grid gap-4 md:grid-cols-2">
                  <section className="rounded-2xl border border-border bg-card p-5">
                    <p className="flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.14em] text-amber-600 dark:text-amber-400">
                      <AlertTriangle className="h-3 w-3" /> Concepts needing re-teaching
                    </p>
                    <div className="mt-3 space-y-2">
                      {activeIntel.misunderstoodConcepts.length === 0 ? (
                        <p className="text-[12px] text-muted-foreground">No class concept data recorded yet.</p>
                      ) : (
                        activeIntel.misunderstoodConcepts.map((c) => (
                          <div key={c.concept} className="flex items-center justify-between rounded-xl border border-border px-3.5 py-2.5">
                            <div>
                              <p className="text-[12.5px] font-medium">{c.concept}</p>
                              <p className="text-[10.5px] text-muted-foreground">
                                {c.strugglingCount} struggling · {c.affectedStudents} active learners
                              </p>
                            </div>
                            <span className="font-mono text-[12.5px] font-medium text-amber-600 dark:text-amber-400 tnum">
                              {c.averageMastery}%
                            </span>
                          </div>
                        ))
                      )}
                    </div>
                  </section>

                  <section className="rounded-2xl border border-border bg-card p-5">
                    <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-rose-500">
                      Common class misconception patterns
                    </p>
                    <div className="mt-3 space-y-2">
                      {activeIntel.commonMisconceptions.length === 0 ? (
                        <p className="text-[12px] text-muted-foreground">No recurring class misconceptions detected yet.</p>
                      ) : (
                        activeIntel.commonMisconceptions.map((m, i) => (
                          <div key={i} className="rounded-xl border border-border px-3.5 py-2.5">
                            <p className="text-[12.5px] font-medium">{m.name}</p>
                            <p className="mt-0.5 text-[11px] text-muted-foreground">
                              {m.concept} · {m.occurrences} occurrences across {m.affectedStudents} anonymized student(s)
                            </p>
                          </div>
                        ))
                      )}
                    </div>
                  </section>
                </div>

                {/* Assignments Publisher */}
                <section className="rounded-2xl border border-border bg-card p-5">
                  <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-muted-foreground">
                    Classroom topic assignments ({activeAssignments.length})
                  </p>
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      if (!asTitle.trim() || !asConcept.trim() || createAssignM.isPending) return;
                      createAssignM.mutate();
                    }}
                    className="mt-3 grid gap-2.5 sm:grid-cols-2 lg:grid-cols-5"
                  >
                    <input
                      value={asTitle}
                      onChange={(e) => setAsTitle(e.target.value)}
                      placeholder="Assignment title"
                      className="h-9 rounded-xl border border-border bg-background px-3 text-[12.5px]"
                    />
                    <input
                      value={asConcept}
                      onChange={(e) => setAsConcept(e.target.value)}
                      placeholder="Target concept"
                      className="h-9 rounded-xl border border-border bg-background px-3 text-[12.5px]"
                    />
                    <select
                      value={asType}
                      onChange={(e) => setAsType(e.target.value as "learn" | "explain" | "exam")}
                      className="h-9 rounded-xl border border-border bg-background px-2.5 text-[12.5px]"
                    >
                      <option value="learn">6-stage Diagnostic Loop</option>
                      <option value="explain">Explain It Back</option>
                      <option value="exam">Mock Exam</option>
                    </select>
                    <input
                      type="date"
                      value={asDue}
                      onChange={(e) => setAsDue(e.target.value)}
                      className="h-9 rounded-xl border border-border bg-background px-2.5 text-[12.5px]"
                    />
                    <button
                      type="submit"
                      disabled={!asTitle.trim() || !asConcept.trim() || createAssignM.isPending}
                      className={`${btnPrimary} h-9 justify-center`}
                    >
                      Assign topic
                    </button>
                  </form>

                  {activeAssignments.length > 0 && (
                    <div className="mt-4 space-y-2">
                      {activeAssignments.map((a) => (
                        <div key={a.id} className="flex items-center justify-between gap-3 rounded-xl border border-border px-3.5 py-2.5">
                          <div>
                            <p className="text-[12.5px] font-medium">{a.title}</p>
                            <p className="text-[11px] text-muted-foreground">
                              {a.concept} · {a.activity_type} {a.due_date ? `· Due ${a.due_date}` : ""}
                            </p>
                          </div>
                          <Link
                            to={(a.activity_type === "explain" ? "/explain" : a.activity_type === "exam" ? "/exam" : "/learn") as "/learn"}
                            search={{ subject: a.subject, concept: a.concept }}
                            className="inline-flex items-center gap-1 text-[11.5px] font-medium text-primary hover:underline"
                          >
                            Preview <ArrowRight className="h-3 w-3" />
                          </Link>
                        </div>
                      ))}
                    </div>
                  )}
                </section>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
