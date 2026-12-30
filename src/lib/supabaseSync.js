/**
 * supabaseSync.js
 *
 * Data-access helpers for the five Supabase tables that back user data.
 * Every function is a silent no-op (returns null) when Supabase is not
 * configured, so the app continues to work in offline / guest mode.
 *
 * Tables
 * ──────
 *  profiles        (id, username, avatar_url, created_at)
 *  user_progress   (user_id, total_xp, completed_lessons, completed_quizzes,
 *                   correct_answers, incorrect_answers, updated_at)
 *  lesson_progress (user_id, lesson_id, is_completed, completed_at)
 *  user_xp         (user_id, xp, level, streak, last_activity)
 *  user_settings   (user_id, theme, language, notifications)
 */

import { supabase, isSupabaseConfigured } from './supabase.js';

// ─── profiles ────────────────────────────────────────────────────────────────

export async function upsertProfile(userId, { username, avatarUrl } = {}) {
  if (!isSupabaseConfigured) return null;
  const { data: existing, error: readError } = await supabase
    .from('profiles').select('username, avatar_url').eq('id', userId).maybeSingle();
  if (readError) {
    console.error('[supabaseSync] read profile before upsert:', readError.message);
    return null;
  }
  const displayName = username || 'Learner';
  if (existing) {
    // Only replace the database trigger's generic placeholder. A returning
    // user's chosen profile name and avatar remain untouched.
    if (existing.username !== 'Learner' || displayName === 'Learner') return true;
    const { error } = await supabase.from('profiles').update({ username: displayName }).eq('id', userId);
    if (error) console.error('[supabaseSync] update placeholder profile:', error.message);
    return error ? null : true;
  }
  const { error } = await supabase.from('profiles').insert({
    id: userId, username: displayName, avatar_url: avatarUrl ?? null,
  });
  if (error) console.error('[supabaseSync] insert profile:', error.message);
  return error ? null : true;
}

export async function fetchProfile(userId) {
  if (!isSupabaseConfigured) return null;
  const { data, error } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', userId)
    .single();
  if (error && error.code !== 'PGRST116') console.error('[supabaseSync] fetchProfile:', error.message);
  return data ?? null;
}

// ─── lesson_progress ─────────────────────────────────────────────────────────

/**
 * Upsert a single completed-lesson record.
 * completedAt is an ISO string.
 */
export async function upsertLessonProgress(userId, lessonId, completedAt) {
  if (!isSupabaseConfigured) return null;
  const { error } = await supabase.from('lesson_progress').upsert(
    {
      user_id: userId,
      lesson_id: lessonId,
      is_completed: true,
      completed_at: completedAt,
    },
    { onConflict: 'user_id,lesson_id' },
  );
  if (error) console.error('[supabaseSync] upsertLessonProgress:', error.message);
  return error ? null : true;
}

/**
 * Fetch all completed lessons for the user.
 * Returns { [lessonId]: isoDate } or null on error.
 */
export async function fetchLessonProgress(userId) {
  if (!isSupabaseConfigured) return null;
  const { data, error } = await supabase
    .from('lesson_progress')
    .select('lesson_id, completed_at')
    .eq('user_id', userId)
    .eq('is_completed', true);
  if (error) {
    console.error('[supabaseSync] fetchLessonProgress:', error.message);
    return null;
  }
  return Object.fromEntries((data ?? []).map((r) => [r.lesson_id, r.completed_at]));
}

// ─── user_progress (aggregate counters) ──────────────────────────────────────

/**
 * Sync aggregate progress counters (derived from client state).
 */
export async function upsertUserProgress(userId, {
  totalXp,
  completedLessons,
  completedQuizzes,
  correctAnswers,
  incorrectAnswers,
}) {
  if (!isSupabaseConfigured) return null;
  const { error } = await supabase.from('user_progress').upsert(
    {
      user_id: userId,
      total_xp: totalXp ?? 0,
      completed_lessons: completedLessons ?? 0,
      completed_quizzes: completedQuizzes ?? 0,
      correct_answers: correctAnswers ?? 0,
      incorrect_answers: incorrectAnswers ?? 0,
      updated_at: new Date().toISOString(),
    },
    { onConflict: 'user_id' },
  );
  if (error) console.error('[supabaseSync] upsertUserProgress:', error.message);
  return error ? null : true;
}

// ─── user_xp ─────────────────────────────────────────────────────────────────

export async function upsertXP(userId, { xp, level, streak, lastActivity }) {
  if (!isSupabaseConfigured) return null;
  const { error } = await supabase.from('user_xp').upsert(
    { user_id: userId, xp, level, streak, last_activity: lastActivity },
    { onConflict: 'user_id' },
  );
  if (error) console.error('[supabaseSync] upsertXP:', error.message);
  return error ? null : true;
}

export async function fetchXP(userId) {
  if (!isSupabaseConfigured) return null;
  const { data, error } = await supabase
    .from('user_xp')
    .select('*')
    .eq('user_id', userId)
    .single();
  if (error && error.code !== 'PGRST116') console.error('[supabaseSync] fetchXP:', error.message);
  return data ?? null;
}

// ─── user_settings ───────────────────────────────────────────────────────────

export async function upsertSettings(userId, { theme, language, notifications }) {
  if (!isSupabaseConfigured) return null;
  const { error } = await supabase.from('user_settings').upsert(
    { user_id: userId, theme, language, notifications: notifications ?? false },
    { onConflict: 'user_id' },
  );
  if (error) console.error('[supabaseSync] upsertSettings:', error.message);
  return error ? null : true;
}

export async function fetchSettings(userId) {
  if (!isSupabaseConfigured) return null;
  const { data, error } = await supabase
    .from('user_settings')
    .select('*')
    .eq('user_id', userId)
    .single();
  if (error && error.code !== 'PGRST116') console.error('[supabaseSync] fetchSettings:', error.message);
  return data ?? null;
}

// ─── Admin API ───────────────────────────────────────────────────────────────
// All writes are protected by RLS: the DB checks is_admin = true on the
// caller's profile row. If the user is not admin, Supabase returns an error.

/** Fetch platform-wide stats for the admin overview. */
export async function fetchAdminStats() {
  if (!isSupabaseConfigured) return null;
  const { data, error } = await supabase.from('admin_stats').select('*').single();
  if (error) { console.error('[supabaseSync] fetchAdminStats:', error.message); return null; }
  return data;
}

/** Fetch all users with their progress for the admin users tab. */
export async function fetchAdminUsers() {
  if (!isSupabaseConfigured) return null;
  const { data, error } = await supabase
    .from('profiles')
    .select('id, username, is_admin, created_at, user_progress(total_xp, completed_lessons, completed_quizzes), user_xp(xp, level, streak)')
    .order('created_at', { ascending: false });
  if (error) { console.error('[supabaseSync] fetchAdminUsers:', error.message); return null; }
  return data ?? [];
}

// ── Admin lessons ─────────────────────────────────────────────

export async function fetchAdminLessons() {
  if (!isSupabaseConfigured) return null;
  const { data, error } = await supabase
    .from('admin_lessons')
    .select('*')
    .order('created_at', { ascending: false });
  if (error) { console.error('[supabaseSync] fetchAdminLessons:', error.message); return null; }
  return data ?? [];
}

export async function insertAdminLesson(userId, lesson) {
  if (!isSupabaseConfigured) return null;
  const { data, error } = await supabase
    .from('admin_lessons')
    .insert({ ...lesson, created_by: userId })
    .select()
    .single();
  if (error) throw new Error(error.message);
  return data;
}

export async function updateAdminLesson(id, lesson) {
  if (!isSupabaseConfigured) return null;
  const { data, error } = await supabase
    .from('admin_lessons')
    .update(lesson)
    .eq('id', id)
    .select()
    .single();
  if (error) throw new Error(error.message);
  return data;
}

export async function deleteAdminLesson(id) {
  if (!isSupabaseConfigured) return null;
  const { error } = await supabase.from('admin_lessons').delete().eq('id', id);
  if (error) throw new Error(error.message);
  return true;
}

// ── Admin quizzes ─────────────────────────────────────────────

export async function fetchAdminQuizzes() {
  if (!isSupabaseConfigured) return null;
  const { data, error } = await supabase
    .from('admin_quizzes')
    .select('*, admin_quiz_questions(*)')
    .order('created_at', { ascending: false });
  if (error) { console.error('[supabaseSync] fetchAdminQuizzes:', error.message); return null; }
  return data ?? [];
}

export async function insertAdminQuiz(userId, quiz) {
  if (!isSupabaseConfigured) return null;
  const { questions, ...quizData } = quiz;
  const { data, error } = await supabase
    .from('admin_quizzes')
    .insert({ ...quizData, created_by: userId })
    .select()
    .single();
  if (error) throw new Error(error.message);
  if (questions?.length) {
    const qRows = questions.map((q, i) => ({ ...q, quiz_id: data.id, sort_order: i }));
    const { error: qErr } = await supabase.from('admin_quiz_questions').insert(qRows);
    if (qErr) throw new Error(qErr.message);
  }
  return data;
}

export async function updateAdminQuiz(id, quiz) {
  if (!isSupabaseConfigured) return null;
  const { questions, ...quizData } = quiz;
  const { data, error } = await supabase
    .from('admin_quizzes')
    .update(quizData)
    .eq('id', id)
    .select()
    .single();
  if (error) throw new Error(error.message);
  if (questions !== undefined) {
    await supabase.from('admin_quiz_questions').delete().eq('quiz_id', id);
    if (questions.length) {
      const qRows = questions.map((q, i) => ({ ...q, quiz_id: id, sort_order: i }));
      const { error: qErr } = await supabase.from('admin_quiz_questions').insert(qRows);
      if (qErr) throw new Error(qErr.message);
    }
  }
  return data;
}

export async function deleteAdminQuiz(id) {
  if (!isSupabaseConfigured) return null;
  const { error } = await supabase.from('admin_quizzes').delete().eq('id', id);
  if (error) throw new Error(error.message);
  return true;
}
