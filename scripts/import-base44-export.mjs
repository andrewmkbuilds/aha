/**
 * Safe, idempotent Base44 -> Supabase data migration utility.
 *
 * Usage:
 *   1. Export Base44 entity JSON files into ./migration-data/
 *      (User.json, UploadedMaterial.json, Concept.json, LearningSession.json,
 *       Question.json, Misconception.json, MisconceptionPattern.json,
 *       LearningProgress.json, ExplanationAttempt.json, GenomeSnapshot.json)
 *   2. Set SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, and USER_EMAIL_MAP (JSON map or single TARGET_USER_ID)
 *   3. Run: node scripts/import-base44-export.mjs --dry-run
 *   4. Run: node scripts/import-base44-export.mjs
 */

import { createHash } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { createClient } from "@supabase/supabase-js";

const DRY_RUN = process.argv.includes("--dry-run");
const DATA_DIR = resolve(process.env.MIGRATION_DATA_DIR || "./migration-data");

function deterministicUuid(namespace, legacyId) {
  const hash = createHash("sha256").update(`${namespace}:${legacyId}`).digest("hex");
  return `${hash.slice(0, 8)}-${hash.slice(8, 12)}-4${hash.slice(13, 16)}-a${hash.slice(17, 20)}-${hash.slice(20, 32)}`;
}

function readJson(fileName) {
  const full = resolve(DATA_DIR, fileName);
  if (!existsSync(full)) return [];
  const raw = JSON.parse(readFileSync(full, "utf8"));
  return Array.isArray(raw) ? raw : Array.isArray(raw.items) ? raw.items : [];
}

async function main() {
  const supabaseUrl = process.env.SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const fallbackUserId = process.env.TARGET_USER_ID || "";
  const userIdMap = process.env.USER_ID_MAP ? JSON.parse(process.env.USER_ID_MAP) : {};

  if (!supabaseUrl || !serviceKey) {
    console.error("Missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY.");
    process.exit(1);
  }

  const supabase = createClient(supabaseUrl, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  const resolveUserId = (record) => {
    const legacy = record.created_by_id || record.user_id || "";
    const mapped = userIdMap[legacy] || fallbackUserId;
    if (!mapped) {
      throw new Error(`No Supabase user_id mapped for legacy user "${legacy}". Set TARGET_USER_ID or USER_ID_MAP.`);
    }
    return mapped;
  };

  const materials = readJson("UploadedMaterial.json");
  const concepts = readJson("Concept.json");
  const sessions = readJson("LearningSession.json");
  const questions = readJson("Question.json");
  const misconceptions = readJson("Misconception.json");
  const patterns = readJson("MisconceptionPattern.json");
  const progress = readJson("LearningProgress.json");
  const explanations = readJson("ExplanationAttempt.json");
  const snapshots = readJson("GenomeSnapshot.json");

  const summary = {
    materials: materials.length,
    concepts: concepts.length,
    sessions: sessions.length,
    questions: questions.length,
    misconceptions: misconceptions.length,
    patterns: patterns.length,
    progress: progress.length,
    explanations: explanations.length,
    snapshots: snapshots.length,
  };

  console.log("Records discovered in", DATA_DIR, summary);
  if (DRY_RUN) {
    console.log("Dry run complete. No database writes executed.");
    return;
  }

  async function upsertBatch(table, rows) {
    if (!rows.length) return;
    const { error } = await supabase.from(table).upsert(rows, { onConflict: "id" });
    if (error) throw new Error(`Failed migrating ${table}: ${error.message}`);
    console.log(`Migrated ${rows.length} rows -> ${table}`);
  }

  await upsertBatch(
    "uploaded_materials",
    materials.map((m) => ({
      id: deterministicUuid("material", m.id),
      user_id: resolveUserId(m),
      file_name: m.file_name || "untitled",
      file_type: m.file_type || "",
      storage_path: m.storage_path || m.file_uri || "",
      title: m.title || m.file_name || "",
      subject: m.subject || "",
      summary: m.summary || "",
      topics: m.topics || [],
      extracted_content: m.extracted_content || "",
      extraction_status: m.extraction_status || "ready",
      error_message: m.error_message || "",
      created_at: m.created_date || new Date().toISOString(),
    })),
  );

  await upsertBatch(
    "concepts",
    concepts.map((c) => ({
      id: deterministicUuid("concept", c.id),
      user_id: resolveUserId(c),
      subject: c.subject || "General",
      topic: c.topic || "",
      name: c.name,
      mastery_score: Number(c.mastery_score) || 0,
      mastery_status: c.mastery_status || "learning",
      attempts: Number(c.attempts) || 0,
      last_reviewed: c.last_reviewed || null,
      prerequisites: Array.isArray(c.prerequisites) ? c.prerequisites : [],
      summary: c.summary || "",
      created_at: c.created_date || new Date().toISOString(),
    })),
  );

  await upsertBatch(
    "learning_sessions",
    sessions.map((s) => ({
      id: deterministicUuid("session", s.id),
      user_id: resolveUserId(s),
      subject: s.subject || "General",
      topic: s.topic || "",
      concept: s.concept,
      question: s.question || "",
      difficulty: s.difficulty || "medium",
      explanation_style: s.explanation_style || "simple",
      status: s.status || "completed",
      grade_level: s.grade_level || "",
      material_id: s.material_id ? deterministicUuid("material", s.material_id) : null,
      started_at: s.started_at || s.created_date || new Date().toISOString(),
      completed_at: s.completed_at || null,
      duration_seconds: Number(s.duration_seconds) || 0,
      mastery_score: Number(s.mastery_score) || 0,
      mastery_status: s.mastery_status || "",
      question_count: Number(s.question_count) || 0,
      correct_count: Number(s.correct_count) || 0,
      hint_count: Number(s.hint_count) || 0,
      diagnosis: s.diagnosis || null,
      lesson: s.lesson || null,
      verification: s.verification || null,
      tutor_messages: Array.isArray(s.tutor_messages) ? s.tutor_messages : [],
      created_at: s.created_date || new Date().toISOString(),
    })),
  );

  await upsertBatch(
    "questions",
    questions.map((q) => ({
      id: deterministicUuid("question", q.id),
      user_id: resolveUserId(q),
      session_id: deterministicUuid("session", q.session_id),
      phase: q.phase || "diagnostic",
      prompt: q.prompt,
      type: q.type || "short_answer",
      options: Array.isArray(q.options) ? q.options : [],
      student_response: q.student_response || "",
      is_correct: typeof q.is_correct === "boolean" ? q.is_correct : null,
      feedback: q.feedback || "",
      hint: q.hint || "",
      hints_used: Number(q.hints_used) || 0,
      difficulty: q.difficulty || "medium",
      concept: q.concept || "",
      tests: q.tests || "",
      explanation: q.explanation || "",
      time_spent_seconds: Number(q.time_spent_seconds) || 0,
      order_index: Number(q.order_index) || 0,
      created_at: q.created_date || new Date().toISOString(),
    })),
  );

  const keyRows = questions
    .filter((q) => q.correct_answer)
    .map((q) => ({
      question_id: deterministicUuid("question", q.id),
      correct_answer: String(q.correct_answer),
    }));
  if (keyRows.length) {
    const { error } = await supabase.from("question_answer_keys").upsert(keyRows, { onConflict: "question_id" });
    if (error) throw new Error(`Failed migrating question_answer_keys: ${error.message}`);
    console.log(`Migrated ${keyRows.length} rows -> question_answer_keys`);
  }

  await upsertBatch(
    "misconceptions",
    misconceptions.map((m) => ({
      id: deterministicUuid("misconception", m.id),
      user_id: resolveUserId(m),
      session_id: m.session_id ? deterministicUuid("session", m.session_id) : null,
      subject: m.subject || "",
      concept: m.concept || "General",
      description: m.description,
      evidence: m.evidence || "",
      resolved: Boolean(m.resolved),
      resolved_at: m.resolved_at || null,
      created_at: m.created_date || new Date().toISOString(),
    })),
  );

  await upsertBatch(
    "misconception_patterns",
    patterns.map((p) => ({
      id: deterministicUuid("pattern", p.id),
      user_id: resolveUserId(p),
      name: p.name,
      key: p.key || "",
      description: p.description || "",
      reasoning_error: p.reasoning_error || "",
      correct_reasoning: p.correct_reasoning || "",
      subject: p.subject || "",
      concept: p.concept || "General",
      related_concepts: Array.isArray(p.related_concepts) ? p.related_concepts : [],
      prerequisite_gaps: Array.isArray(p.prerequisite_gaps) ? p.prerequisite_gaps : [],
      frequency: Number(p.frequency) || 1,
      first_identified: p.first_identified || p.created_date || new Date().toISOString(),
      last_observed: p.last_observed || p.created_date || new Date().toISOString(),
      resolved_at: p.resolved_at || null,
      origin: p.origin === "ai" ? "ai" : "diagnosis",
      status: ["active", "recurring", "resolved"].includes(p.status) ? p.status : "active",
      evidence: Array.isArray(p.evidence)
        ? p.evidence.map((e) => ({
            ...e,
            session_id: e.session_id ? deterministicUuid("session", e.session_id) : "",
          }))
        : [],
      created_at: p.created_date || new Date().toISOString(),
    })),
  );

  await upsertBatch(
    "learning_progress",
    progress.map((p) => ({
      id: deterministicUuid("progress", p.id),
      user_id: resolveUserId(p),
      subject: p.subject || "General",
      concept: p.concept,
      previous_mastery: Number(p.previous_mastery) || 0,
      current_mastery: Number(p.current_mastery) || 0,
      session_id: p.session_id ? deterministicUuid("session", p.session_id) : null,
      mastery_status: p.mastery_status || "",
      created_at: p.created_date || new Date().toISOString(),
    })),
  );

  await upsertBatch(
    "explanation_attempts",
    explanations.map((e) => ({
      id: deterministicUuid("explanation", e.id),
      user_id: resolveUserId(e),
      subject: e.subject || "",
      concept: e.concept,
      prompt: e.prompt || "",
      response: e.response,
      accuracy: Number(e.accuracy) || 0,
      reasoning: Number(e.reasoning) || 0,
      application: Number(e.application) || 0,
      clarity: Number(e.clarity) || 0,
      overall: Number(e.overall) || 0,
      strengths: Array.isArray(e.strengths) ? e.strengths : [],
      gaps: Array.isArray(e.gaps) ? e.gaps : [],
      missing_reasoning: Array.isArray(e.missing_reasoning) ? e.missing_reasoning : [],
      incorrect_assumptions: Array.isArray(e.incorrect_assumptions) ? e.incorrect_assumptions : [],
      feedback: e.feedback || "",
      attempt_number: Number(e.attempt_number) || 1,
      session_id: e.session_id ? deterministicUuid("session", e.session_id) : null,
      evaluated_at: e.evaluated_at || e.created_date || new Date().toISOString(),
      created_at: e.created_date || new Date().toISOString(),
    })),
  );

  await upsertBatch(
    "genome_snapshots",
    snapshots.map((s) => ({
      id: deterministicUuid("snapshot", s.id),
      user_id: resolveUserId(s),
      captured_at: s.captured_at || s.created_date || new Date().toISOString(),
      trigger: s.trigger === "explanation" ? "explanation" : "session",
      conceptual: typeof s.conceptual === "number" ? s.conceptual : null,
      application: typeof s.application === "number" ? s.application : null,
      retention: typeof s.retention === "number" ? s.retention : null,
      reasoning: typeof s.reasoning === "number" ? s.reasoning : null,
      consistency: typeof s.consistency === "number" ? s.consistency : null,
      samples: s.samples || {},
      created_at: s.created_date || new Date().toISOString(),
    })),
  );

  console.log("Migration completed successfully.");
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
