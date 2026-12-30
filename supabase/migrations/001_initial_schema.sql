-- ============================================================
--  IT Knowledge Hub — Supabase Schema
--  Run this in: Supabase Dashboard → SQL Editor → New query
-- ============================================================

-- ── 1. profiles ──────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.profiles (
  id          uuid PRIMARY KEY REFERENCES auth.users (id) ON DELETE CASCADE,
  username    text NOT NULL DEFAULT 'Learner',
  avatar_url  text,
  created_at  timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

-- Each user can read and update only their own profile row.
CREATE POLICY "profiles: own row select"
  ON public.profiles FOR SELECT
  USING (auth.uid() = id);

CREATE POLICY "profiles: own row insert"
  ON public.profiles FOR INSERT
  WITH CHECK (auth.uid() = id);

CREATE POLICY "profiles: own row update"
  ON public.profiles FOR UPDATE
  USING (auth.uid() = id);

-- ── 2. user_progress ─────────────────────────────────────────
-- Aggregate counters for the user's overall progress.
CREATE TABLE IF NOT EXISTS public.user_progress (
  id                 uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id            uuid NOT NULL REFERENCES auth.users (id) ON DELETE CASCADE,
  total_xp           integer NOT NULL DEFAULT 0,
  completed_lessons  integer NOT NULL DEFAULT 0,
  completed_quizzes  integer NOT NULL DEFAULT 0,
  correct_answers    integer NOT NULL DEFAULT 0,
  incorrect_answers  integer NOT NULL DEFAULT 0,
  updated_at         timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id)
);

ALTER TABLE public.user_progress ENABLE ROW LEVEL SECURITY;

CREATE POLICY "user_progress: own row select"
  ON public.user_progress FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "user_progress: own row insert"
  ON public.user_progress FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "user_progress: own row update"
  ON public.user_progress FOR UPDATE
  USING (auth.uid() = user_id);

-- ── 3. lesson_progress ───────────────────────────────────────
-- One row per (user, lesson). Tracks individual lesson completion.
CREATE TABLE IF NOT EXISTS public.lesson_progress (
  id           uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id      uuid NOT NULL REFERENCES auth.users (id) ON DELETE CASCADE,
  lesson_id    text NOT NULL,
  is_completed boolean NOT NULL DEFAULT false,
  completed_at timestamptz,
  UNIQUE (user_id, lesson_id)
);

ALTER TABLE public.lesson_progress ENABLE ROW LEVEL SECURITY;

CREATE POLICY "lesson_progress: own rows select"
  ON public.lesson_progress FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "lesson_progress: own rows insert"
  ON public.lesson_progress FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "lesson_progress: own rows update"
  ON public.lesson_progress FOR UPDATE
  USING (auth.uid() = user_id);

-- ── 4. user_xp ───────────────────────────────────────────────
-- XP, level, and streak. One row per user.
CREATE TABLE IF NOT EXISTS public.user_xp (
  user_id        uuid PRIMARY KEY REFERENCES auth.users (id) ON DELETE CASCADE,
  xp             integer NOT NULL DEFAULT 0,
  level          integer NOT NULL DEFAULT 1,
  streak         integer NOT NULL DEFAULT 0,
  last_activity  timestamptz
);

ALTER TABLE public.user_xp ENABLE ROW LEVEL SECURITY;

CREATE POLICY "user_xp: own row select"
  ON public.user_xp FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "user_xp: own row insert"
  ON public.user_xp FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "user_xp: own row update"
  ON public.user_xp FOR UPDATE
  USING (auth.uid() = user_id);

-- ── 5. user_settings ─────────────────────────────────────────
-- Theme, language, and notification preferences. One row per user.
CREATE TABLE IF NOT EXISTS public.user_settings (
  user_id        uuid PRIMARY KEY REFERENCES auth.users (id) ON DELETE CASCADE,
  theme          text NOT NULL DEFAULT 'default-blue',
  language       text NOT NULL DEFAULT 'en',
  notifications  boolean NOT NULL DEFAULT false
);

ALTER TABLE public.user_settings ENABLE ROW LEVEL SECURITY;

CREATE POLICY "user_settings: own row select"
  ON public.user_settings FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "user_settings: own row insert"
  ON public.user_settings FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "user_settings: own row update"
  ON public.user_settings FOR UPDATE
  USING (auth.uid() = user_id);

-- ── 6. Auto-create rows on sign-up ───────────────────────────
-- A database trigger creates the initial profile + progress rows the moment
-- a new user is confirmed.  This guarantees every new account starts at zero
-- without relying on the frontend to create these records.

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  -- Profile (name comes from the sign-up metadata if supplied)
  INSERT INTO public.profiles (id, username)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'display_name', 'Learner')
  )
  ON CONFLICT (id) DO NOTHING;

  -- Aggregate progress counters start at zero
  INSERT INTO public.user_progress (user_id)
  VALUES (NEW.id)
  ON CONFLICT (user_id) DO NOTHING;

  -- XP starts at zero
  INSERT INTO public.user_xp (user_id)
  VALUES (NEW.id)
  ON CONFLICT (user_id) DO NOTHING;

  -- Default settings
  INSERT INTO public.user_settings (user_id)
  VALUES (NEW.id)
  ON CONFLICT (user_id) DO NOTHING;

  RETURN NEW;
END;
$$;

-- Attach the trigger to auth.users
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();
