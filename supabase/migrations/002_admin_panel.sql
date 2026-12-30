-- ============================================================
--  IT Knowledge Hub — Admin Panel Schema
--  Run this AFTER 001_initial_schema.sql
--  Supabase Dashboard → SQL Editor → New query
-- ============================================================

-- ── 1. Add is_admin flag to profiles ──────────────────────────
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS is_admin boolean NOT NULL DEFAULT false;

-- IMPORTANT: Grant admin access manually in Supabase SQL Editor:
--   UPDATE public.profiles SET is_admin = true WHERE id = 'your-user-uuid';
-- Never allow the frontend to set this value.

-- ── 2. admin_lessons ─────────────────────────────────────────
-- Stores lessons that admins create/edit via the admin panel.
-- These are separate from the static courses.js catalogue.
CREATE TABLE IF NOT EXISTS public.admin_lessons (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  course_id   text NOT NULL CHECK (course_id IN ('html', 'css', 'js')),
  title       text NOT NULL,
  body        text NOT NULL DEFAULT '',
  code        text NOT NULL DEFAULT '',
  minutes     integer NOT NULL DEFAULT 5 CHECK (minutes > 0),
  level       text NOT NULL DEFAULT 'Beginner',
  created_by  uuid NOT NULL REFERENCES auth.users (id) ON DELETE SET NULL,
  created_at  timestamptz NOT NULL DEFAULT now(),
  updated_at  timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.admin_lessons ENABLE ROW LEVEL SECURITY;

-- Everyone can read lessons
CREATE POLICY "admin_lessons: public read"
  ON public.admin_lessons FOR SELECT
  TO authenticated
  USING (true);

-- Only admins can insert
CREATE POLICY "admin_lessons: admin insert"
  ON public.admin_lessons FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND is_admin = true)
  );

-- Only admins can update
CREATE POLICY "admin_lessons: admin update"
  ON public.admin_lessons FOR UPDATE
  TO authenticated
  USING (
    EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND is_admin = true)
  );

-- Only admins can delete
CREATE POLICY "admin_lessons: admin delete"
  ON public.admin_lessons FOR DELETE
  TO authenticated
  USING (
    EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND is_admin = true)
  );

-- ── 3. admin_quizzes ─────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.admin_quizzes (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  course_id   text NOT NULL CHECK (course_id IN ('html', 'css', 'js')),
  title       text NOT NULL,
  created_by  uuid NOT NULL REFERENCES auth.users (id) ON DELETE SET NULL,
  created_at  timestamptz NOT NULL DEFAULT now(),
  updated_at  timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.admin_quizzes ENABLE ROW LEVEL SECURITY;

CREATE POLICY "admin_quizzes: public read"
  ON public.admin_quizzes FOR SELECT
  TO authenticated USING (true);

CREATE POLICY "admin_quizzes: admin insert"
  ON public.admin_quizzes FOR INSERT
  TO authenticated
  WITH CHECK (EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND is_admin = true));

CREATE POLICY "admin_quizzes: admin update"
  ON public.admin_quizzes FOR UPDATE
  TO authenticated
  USING (EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND is_admin = true));

CREATE POLICY "admin_quizzes: admin delete"
  ON public.admin_quizzes FOR DELETE
  TO authenticated
  USING (EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND is_admin = true));

-- ── 4. admin_quiz_questions ───────────────────────────────────
CREATE TABLE IF NOT EXISTS public.admin_quiz_questions (
  id           uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  quiz_id      uuid NOT NULL REFERENCES public.admin_quizzes (id) ON DELETE CASCADE,
  question     text NOT NULL,
  options      jsonb NOT NULL DEFAULT '[]',
  answer       integer NOT NULL DEFAULT 0,
  explanation  text NOT NULL DEFAULT '',
  sort_order   integer NOT NULL DEFAULT 0
);

ALTER TABLE public.admin_quiz_questions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "admin_quiz_questions: public read"
  ON public.admin_quiz_questions FOR SELECT
  TO authenticated USING (true);

CREATE POLICY "admin_quiz_questions: admin insert"
  ON public.admin_quiz_questions FOR INSERT
  TO authenticated
  WITH CHECK (EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND is_admin = true));

CREATE POLICY "admin_quiz_questions: admin update"
  ON public.admin_quiz_questions FOR UPDATE
  TO authenticated
  USING (EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND is_admin = true));

CREATE POLICY "admin_quiz_questions: admin delete"
  ON public.admin_quiz_questions FOR DELETE
  TO authenticated
  USING (EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND is_admin = true));

-- ── 5. Admin stats view ───────────────────────────────────────
-- A single query returns all the numbers the admin overview needs.
-- Admins only — enforced by checking is_admin in the application layer
-- (the view itself is not RLS-restricted because it only exposes aggregates).
CREATE OR REPLACE VIEW public.admin_stats AS
SELECT
  (SELECT COUNT(*) FROM auth.users)                                AS total_users,
  (SELECT COUNT(*) FROM public.admin_lessons)                      AS admin_lessons,
  (SELECT COUNT(*) FROM public.admin_quizzes)                      AS admin_quizzes,
  (SELECT COALESCE(SUM(completed_lessons), 0) FROM public.user_progress) AS total_completions,
  (SELECT COALESCE(SUM(total_xp), 0)          FROM public.user_progress) AS total_xp;

-- ── 6. Auto-update updated_at ─────────────────────────────────
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN NEW.updated_at = now(); RETURN NEW; END;
$$;

CREATE TRIGGER admin_lessons_updated_at
  BEFORE UPDATE ON public.admin_lessons
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TRIGGER admin_quizzes_updated_at
  BEFORE UPDATE ON public.admin_quizzes
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
