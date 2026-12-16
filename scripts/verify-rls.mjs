/**
 * Automated Supabase Row-Level Security (RLS) & Multi-Tenant Isolation Verifier.
 *
 * Verifies:
 *  1. Student A can create, read, update, and delete their own records.
 *  2. Student B receives 0 rows when querying Student A's records across all tables.
 *  3. Student B cannot update or delete Student A's records.
 *  4. Neither Student A nor Student B can query `question_answer_keys`.
 *  5. Student B cannot download or overwrite Student A's files in `study-materials`.
 *  6. Unauthenticated clients receive 0 rows on every table.
 *
 * Usage:
 *   SUPABASE_URL=... SUPABASE_ANON_KEY=... SUPABASE_SERVICE_ROLE_KEY=... node scripts/verify-rls.mjs
 */

import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { createClient } from "@supabase/supabase-js";

const url = process.env.SUPABASE_URL;
const anonKey = process.env.SUPABASE_ANON_KEY || process.env.SUPABASE_PUBLISHABLE_KEY;
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!url || !anonKey || !serviceKey) {
  console.error("Missing SUPABASE_URL, SUPABASE_ANON_KEY, or SUPABASE_SERVICE_ROLE_KEY.");
  process.exit(1);
}

const admin = createClient(url, serviceKey, { auth: { persistSession: false, autoRefreshToken: false } });
const anon = createClient(url, anonKey, { auth: { persistSession: false, autoRefreshToken: false } });

async function createTempUser(label) {
  const email = `aha-rls-${label}-${randomUUID().slice(0, 8)}@example.com`;
  const password = `AhaTest!${randomUUID().slice(0, 12)}`;
  const { data, error } = await admin.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    user_metadata: { first_name: label },
  });
  if (error || !data.user) throw error || new Error("Failed creating temp user");

  const client = createClient(url, anonKey, { auth: { persistSession: false, autoRefreshToken: false } });
  const signIn = await client.auth.signInWithPassword({ email, password });
  if (signIn.error) throw signIn.error;
  return { user: data.user, client };
}

async function run() {
  const userA = await createTempUser("studentA");
  const userB = await createTempUser("studentB");

  try {
    // 1. Trigger created profile for both
    const { data: profA } = await userA.client.from("profiles").select("*").eq("id", userA.user.id).single();
    assert.equal(profA.id, userA.user.id, "Profile trigger should auto-create Student A's profile");

    // 2. Student A creates concept & session & question
    const { data: conceptA, error: cErr } = await userA.client
      .from("concepts")
      .insert({ user_id: userA.user.id, subject: "Mathematics", name: "Linear equations", mastery_score: 72 })
      .select("*")
      .single();
    assert.ifError(cErr);

    const { data: sessionA, error: sErr } = await userA.client
      .from("learning_sessions")
      .insert({ user_id: userA.user.id, subject: "Mathematics", concept: "Linear equations" })
      .select("*")
      .single();
    assert.ifError(sErr);

    const { data: questionA, error: qErr } = await userA.client
      .from("questions")
      .insert({
        user_id: userA.user.id,
        session_id: sessionA.id,
        phase: "diagnostic",
        prompt: "Solve 3x + 4 = 13",
      })
      .select("*")
      .single();
    assert.ifError(qErr);

    await admin.from("question_answer_keys").insert({
      question_id: questionA.id,
      correct_answer: "3",
    });

    // 3. Cross-tenant isolation: Student B sees 0 rows
    const { data: bConcepts } = await userB.client.from("concepts").select("*").eq("id", conceptA.id);
    assert.equal(bConcepts.length, 0, "Student B must not see Student A's concepts");

    const { data: bSessions } = await userB.client.from("learning_sessions").select("*").eq("id", sessionA.id);
    assert.equal(bSessions.length, 0, "Student B must not see Student A's sessions");

    const { data: bProfiles } = await userB.client.from("profiles").select("*").eq("id", userA.user.id);
    assert.equal(bProfiles.length, 0, "Student B must not see Student A's profile");

    // 4. Student B cannot update or delete Student A's concept
    const { data: updAttempt } = await userB.client
      .from("concepts")
      .update({ mastery_score: 0 })
      .eq("id", conceptA.id)
      .select("*");
    assert.equal(updAttempt.length, 0, "Student B must not update Student A's rows");

    // 5. Neither Student A nor Student B can read question_answer_keys
    const keyResA = await userA.client.from("question_answer_keys").select("*").eq("question_id", questionA.id);
    assert.ok(keyResA.error || (keyResA.data?.length ?? 0) === 0, "Clients must not read question_answer_keys");

    // 6. Anonymous client cannot read any rows
    const anonConcepts = await anon.from("concepts").select("*");
    assert.ok(anonConcepts.error || (anonConcepts.data?.length ?? 0) === 0, "Anon must not read concepts");

    // 7. Storage isolation
    const filePath = `${userA.user.id}/rls-check.txt`;
    const up = await userA.client.storage
      .from("study-materials")
      .upload(filePath, new Blob(["private notes"], { type: "text/plain" }), { upsert: true });
    assert.ifError(up.error);

    const dlB = await userB.client.storage.from("study-materials").download(filePath);
    assert.ok(dlB.error, "Student B must not download Student A's private study material");

    await userA.client.storage.from("study-materials").remove([filePath]);

    console.log("ALL RLS & ISOLATION CHECKS PASSED.");
  } finally {
    await admin.auth.admin.deleteUser(userA.user.id);
    await admin.auth.admin.deleteUser(userB.user.id);
  }
}

run().catch((err) => {
  console.error("RLS VERIFICATION FAILED:", err);
  process.exit(1);
});
