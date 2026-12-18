import { getSupabase } from "@/lib/supabase";
import type {
  Concept,
  ExplanationAttempt,
  ExplanationStyle,
  LearningSession,
  Misconception,
  MisconceptionPattern,
  Profile,
  Question,
  UploadedMaterial,
} from "@/types/database";

const BUCKET = "study-materials";

function sanitizeFileName(name: string): string {
  return name.replace(/[^a-zA-Z0-9._-]/g, "_").slice(0, 120) || "study-notes";
}

export const ahaDb = {
  async getProfile(userId: string): Promise<Profile | null> {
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
    const { data, error } = await getSupabase()
      .from("profiles")
      .upsert({ id: userId, ...patch }, { onConflict: "id" })
      .select("*")
      .single();
    if (error) throw error;
    return data as Profile;
  },

  async listConcepts(orderBy: "updated_at" | "mastery_score" = "updated_at", ascending = false, limit = 200) {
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
    const { data, error } = await getSupabase()
      .from("questions")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(limit);
    if (error) throw error;
    return (data ?? []) as Question[];
  },

  async listIncorrectQuestions(limit = 20): Promise<Question[]> {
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
    const { data, error } = await getSupabase()
      .from("misconceptions")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(limit);
    if (error) throw error;
    return (data ?? []) as Misconception[];
  },

  async listPatterns(limit = 100): Promise<MisconceptionPattern[]> {
    const { data, error } = await getSupabase()
      .from("misconception_patterns")
      .select("*")
      .order("frequency", { ascending: false })
      .limit(limit);
    if (error) throw error;
    return (data ?? []) as MisconceptionPattern[];
  },

  async listExplanationAttempts(concept: string, limit = 20): Promise<ExplanationAttempt[]> {
    const { data, error } = await getSupabase()
      .from("explanation_attempts")
      .select("*")
      .eq("concept", concept)
      .order("created_at", { ascending: false })
      .limit(limit);
    if (error) throw error;
    return (data ?? []).map((row) => ({
      ...(row as ExplanationAttempt),
      accuracy: Number(row.accuracy) || 0,
      reasoning: Number(row.reasoning) || 0,
      application: Number(row.application) || 0,
      clarity: Number(row.clarity) || 0,
      overall: Number(row.overall) || 0,
    }));
  },

  async listMaterials(limit = 50): Promise<UploadedMaterial[]> {
    const { data, error } = await getSupabase()
      .from("uploaded_materials")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(limit);
    if (error) throw error;
    return (data ?? []) as UploadedMaterial[];
  },

  async uploadPrivateMaterial(userId: string, file: File): Promise<string> {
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
    if (!storagePath) return;
    await getSupabase().storage.from(BUCKET).remove([storagePath]);
  },

  async deleteMaterial(material: Pick<UploadedMaterial, "id" | "storage_path">): Promise<void> {
    const supabase = getSupabase();
    if (material.storage_path) {
      await supabase.storage.from(BUCKET).remove([material.storage_path]);
    }
    const { error } = await supabase.from("uploaded_materials").delete().eq("id", material.id);
    if (error) throw error;
  },
};
