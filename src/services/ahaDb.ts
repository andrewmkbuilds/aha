import { isDemoMode } from "@/lib/demoMode";
import { demoStore } from "@/lib/demoStore";
import { getSupabase } from "@/lib/supabase";
import type {
  Classroom,
  ClassroomAssignment,
  Concept,
  ExamAttempt,
  ExplanationAttempt,
  ExplanationStyle,
  KnowledgeGap,
  LearningSession,
  Misconception,
  MisconceptionPattern,
  Profile,
  Question,
  StudyPlan,
  StudyPlanItem,
  TutorThread,
  UploadedMaterial,
  WhatIfScenario,
} from "@/types/database";

const BUCKET = "study-materials";

function sanitizeFileName(name: string): string {
  return name.replace(/[^a-zA-Z0-9._-]/g, "_").slice(0, 120) || "study-notes";
}

export const ahaDb = {
  async getProfile(userId: string): Promise<Profile | null> {
    if (isDemoMode()) return null;
    const { data, error } = await getSupabase().from("profiles").select("*").eq("id", userId).maybeSingle();
    if (error) throw error;
    return data as Profile | null;
  },

  async upsertProfile(
    userId: string,
    patch: Partial<{
      first_name: string;
      grade_level: string;
      preferred_subjects: string[];
      explanation_style: ExplanationStyle;
      learning_goals: string;
      onboarded: boolean;
    }>,
  ): Promise<Profile> {
    if (isDemoMode()) {
      throw new Error("Profile changes are disabled in ForgeHacks Judge Demo mode. Sign in to save your own profile.");
    }
    const { data, error } = await getSupabase()
      .from("profiles")
      .upsert({ id: userId, ...patch }, { onConflict: "id" })
      .select("*")
      .single();
    if (error) throw error;
    return data as Profile;
  },

  async listConcepts(orderBy: "updated_at" | "mastery_score" = "updated_at", ascending = false, limit = 200) {
    if (isDemoMode()) {
      const items = demoStore.listConcepts();
      return items.sort((a, b) => {
        const av = orderBy === "mastery_score" ? a.mastery_score : Date.parse(a.updated_at);
        const bv = orderBy === "mastery_score" ? b.mastery_score : Date.parse(b.updated_at);
        return ascending ? av - bv : bv - av;
      });
    }
    const { data, error } = await getSupabase()
      .from("concepts")
      .select("*")
      .order(orderBy, { ascending })
      .limit(limit);
    if (error) throw error;
    return (data ?? []).map((row) => ({
      ...(row as Concept),
      mastery_score: Number(row.mastery_score) || 0,
    }));
  },

  async listSessions(limit = 100): Promise<LearningSession[]> {
    if (isDemoMode()) return demoStore.listSessions();
    const { data, error } = await getSupabase()
      .from("learning_sessions")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(limit);
    if (error) throw error;
    return (data ?? []).map((row) => ({
      ...(row as LearningSession),
      mastery_score: Number(row.mastery_score) || 0,
    }));
  },

  async listSessionsSince(isoDate: string, limit = 200): Promise<LearningSession[]> {
    if (isDemoMode()) return demoStore.listSessions();
    const { data, error } = await getSupabase()
      .from("learning_sessions")
      .select("*")
      .gte("created_at", isoDate)
      .order("created_at", { ascending: false })
      .limit(limit);
    if (error) throw error;
    return (data ?? []) as LearningSession[];
  },

  async listConceptSessions(subject: string, concept: string, limit = 20): Promise<LearningSession[]> {
    if (isDemoMode()) return demoStore.listConceptSessions(subject, concept);
    const { data, error } = await getSupabase()
      .from("learning_sessions")
      .select("*")
      .eq("subject", subject)
      .eq("concept", concept)
      .order("created_at", { ascending: false })
      .limit(limit);
    if (error) throw error;
    return (data ?? []).map((row) => ({
      ...(row as LearningSession),
      mastery_score: Number(row.mastery_score) || 0,
    }));
  },

  async listQuestions(limit = 400): Promise<Question[]> {
    if (isDemoMode()) return demoStore.listQuestions();
    const { data, error } = await getSupabase()
      .from("questions")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(limit);
    if (error) throw error;
    return (data ?? []) as Question[];
  },

  async listIncorrectQuestions(limit = 20): Promise<Question[]> {
    if (isDemoMode()) return demoStore.listIncorrectQuestions();
    const { data, error } = await getSupabase()
      .from("questions")
      .select("*")
      .eq("is_correct", false)
      .order("created_at", { ascending: false })
      .limit(limit);
    if (error) throw error;
    return (data ?? []) as Question[];
  },

  async listMisconceptions(limit = 200): Promise<Misconception[]> {
    if (isDemoMode()) return demoStore.listMisconceptions();
    const { data, error } = await getSupabase()
      .from("misconceptions")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(limit);
    if (error) throw error;
    return (data ?? []) as Misconception[];
  },

  async listPatterns(limit = 100): Promise<MisconceptionPattern[]> {
    if (isDemoMode()) return demoStore.listPatterns();
    const { data, error } = await getSupabase()
      .from("misconception_patterns")
      .select("*")
      .order("frequency", { ascending: false })
      .limit(limit);
    if (error) throw error;
    return (data ?? []) as MisconceptionPattern[];
  },

  async listExplanationAttempts(concept?: string, limit = 25): Promise<ExplanationAttempt[]> {
    if (isDemoMode()) return demoStore.listExplanationAttempts(concept);
    let query = getSupabase()
      .from("explanation_attempts")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(limit);
    if (concept) query = query.eq("concept", concept);
    const { data, error } = await query;
    if (error) throw error;
    return (data ?? []).map((row) => ({
      ...(row as ExplanationAttempt),
      accuracy: Number(row.accuracy) || 0,
      reasoning: Number(row.reasoning) || 0,
      application: Number(row.application) || 0,
      completeness: Number(row.completeness) || 0,
      clarity: Number(row.clarity) || 0,
      overall: Number(row.overall) || 0,
    }));
  },

  async listMaterials(limit = 50): Promise<UploadedMaterial[]> {
    if (isDemoMode()) return demoStore.listMaterials();
    const { data, error } = await getSupabase()
      .from("uploaded_materials")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(limit);
    if (error) throw error;
    return (data ?? []) as UploadedMaterial[];
  },

  async uploadPrivateMaterial(userId: string, file: File): Promise<string> {
    if (isDemoMode()) {
      throw new Error("File uploads are disabled in Demo Sandbox. Sign in to upload your own study materials.");
    }
    const storagePath = `${userId}/${Date.now()}-${sanitizeFileName(file.name)}`;
    const { error } = await getSupabase()
      .storage.from(BUCKET)
      .upload(storagePath, file, {
        contentType: file.type || undefined,
        upsert: false,
      });
    if (error) throw new Error(error.message || "Could not upload that file.");
    return storagePath;
  },

  async removeStoragePath(storagePath: string): Promise<void> {
    if (!storagePath || isDemoMode()) return;
    await getSupabase().storage.from(BUCKET).remove([storagePath]);
  },

  async deleteMaterial(material: Pick<UploadedMaterial, "id" | "storage_path">): Promise<void> {
    if (isDemoMode()) return;
    const supabase = getSupabase();
    if (material.storage_path) {
      await supabase.storage.from(BUCKET).remove([material.storage_path]);
    }
    const { error } = await supabase.from("uploaded_materials").delete().eq("id", material.id);
    if (error) throw error;
  },

  /* ---------------- AHA 2.0 Direct RLS Queries ---------------- */

  async listKnowledgeGaps(): Promise<KnowledgeGap[]> {
    if (isDemoMode()) return demoStore.listKnowledgeGaps();
    const { data, error } = await getSupabase()
      .from("knowledge_gaps")
      .select("*")
      .eq("status", "open")
      .order("created_at", { ascending: false })
      .limit(20);
    if (error) throw error;
    return (data ?? []) as KnowledgeGap[];
  },

  async updateKnowledgeGapStatus(id: string, status: "open" | "addressed" | "dismissed"): Promise<void> {
    if (isDemoMode()) return;
    const { error } = await getSupabase().from("knowledge_gaps").update({ status }).eq("id", id);
    if (error) throw error;
  },

  async listTutorThreads(limit = 25): Promise<TutorThread[]> {
    if (isDemoMode()) return demoStore.listTutorThreads();
    const { data, error } = await getSupabase()
      .from("tutor_threads")
      .select("*")
      .order("updated_at", { ascending: false })
      .limit(limit);
    if (error) throw error;
    return (data ?? []) as TutorThread[];
  },

  async deleteTutorThread(id: string): Promise<void> {
    if (isDemoMode()) return;
    const { error } = await getSupabase().from("tutor_threads").delete().eq("id", id);
    if (error) throw error;
  },

  async listExams(limit = 20): Promise<ExamAttempt[]> {
    if (isDemoMode()) return demoStore.listExams();
    const { data, error } = await getSupabase()
      .from("exam_attempts")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(limit);
    if (error) throw error;
    return (data ?? []).map((row) => ({
      ...(row as ExamAttempt),
      overall_score: row.overall_score !== null ? Number(row.overall_score) : null,
      earned_marks: Number(row.earned_marks) || 0,
    }));
  },

  async listWhatIfs(limit = 15): Promise<WhatIfScenario[]> {
    if (isDemoMode()) return demoStore.listWhatIfs();
    const { data, error } = await getSupabase()
      .from("what_if_scenarios")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(limit);
    if (error) throw error;
    return (data ?? []) as WhatIfScenario[];
  },

  async getActiveStudyPlan(): Promise<{ plan: StudyPlan | null; items: StudyPlanItem[] }> {
    if (isDemoMode()) return demoStore.getActiveStudyPlan();
    const { data: plan, error } = await getSupabase()
      .from("study_plans")
      .select("*")
      .eq("active", true)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();
    if (error) throw error;
    if (!plan) return { plan: null, items: [] };
    const { data: items, error: iErr } = await getSupabase()
      .from("study_plan_items")
      .select("*")
      .eq("plan_id", plan.id)
      .order("scheduled_date", { ascending: true })
      .order("sort_order", { ascending: true })
      .limit(60);
    if (iErr) throw iErr;
    return { plan: plan as StudyPlan, items: (items ?? []) as StudyPlanItem[] };
  },

  async updateStudyPlanItem(
    id: string,
    patch: Partial<Pick<StudyPlanItem, "status" | "scheduled_date" | "duration_minutes" | "concept" | "activity_type">>,
  ): Promise<void> {
    if (isDemoMode()) {
      if (patch.status) demoStore.updatePlanItemStatus(id, patch.status);
      return;
    }
    const { error } = await getSupabase().from("study_plan_items").update(patch).eq("id", id);
    if (error) throw error;
  },

  async addStudyPlanItem(
    userId: string,
    planId: string,
    item: Omit<StudyPlanItem, "id" | "plan_id" | "sort_order">,
  ): Promise<void> {
    if (isDemoMode()) {
      demoStore.addPlanItem(item);
      return;
    }
    const { error } = await getSupabase()
      .from("study_plan_items")
      .insert({ user_id: userId, plan_id: planId, ...item, sort_order: 99 });
    if (error) throw error;
  },

  async deleteStudyPlanItem(id: string): Promise<void> {
    if (isDemoMode()) {
      demoStore.deletePlanItem(id);
      return;
    }
    const { error } = await getSupabase().from("study_plan_items").delete().eq("id", id);
    if (error) throw error;
  },

  async listClassrooms(userId: string): Promise<{ teaching: Classroom[]; enrolled: Classroom[] }> {
    if (isDemoMode()) return demoStore.listClassrooms();
    const { data, error } = await getSupabase()
      .from("classrooms")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(30);
    if (error) throw error;
    const all = (data ?? []) as Classroom[];
    return {
      teaching: all.filter((c) => c.teacher_id === userId),
      enrolled: all.filter((c) => c.teacher_id !== userId),
    };
  },

  async listClassroomAssignments(classroomId: string): Promise<ClassroomAssignment[]> {
    if (isDemoMode()) return demoStore.listClassroomAssignments(classroomId);
    const { data, error } = await getSupabase()
      .from("classroom_assignments")
      .select("*")
      .eq("classroom_id", classroomId)
      .order("created_at", { ascending: false })
      .limit(40);
    if (error) throw error;
    return (data ?? []) as ClassroomAssignment[];
  },

  async deleteClassroom(id: string): Promise<void> {
    if (isDemoMode()) return;
    const { error } = await getSupabase().from("classrooms").delete().eq("id", id);
    if (error) throw error;
  },

  async deleteAssignment(id: string): Promise<void> {
    if (isDemoMode()) return;
    const { error } = await getSupabase().from("classroom_assignments").delete().eq("id", id);
    if (error) throw error;
  },
};
