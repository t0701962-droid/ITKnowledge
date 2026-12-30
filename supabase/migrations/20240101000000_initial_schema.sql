-- =============================================================
-- IT Knowledge Hub — Supabase Initial Schema
-- Run this in: Supabase Dashboard → SQL Editor → New query
-- =============================================================

-- ── profiles ────────────────────────────────────────────────
create table if not exists public.profiles (
  id          uuid primary key references auth.users(id) on delete cascade,
  username    text,
  avatar_url  text,
  is_premium  boolean not null default false,
  created_at  timestamptz not null default now()
);

alter table public.profiles enable row level security;

create policy "Users can view their own profile"
  on public.profiles for select
  using (auth.uid() = id);

create policy "Users can insert their own profile"
  on public.profiles for insert
  with check (auth.uid() = id);

create policy "Users can update their own profile"
  on public.profiles for update
  using (auth.uid() = id);


-- ── user_progress ───────────────────────────────────────────
create table if not exists public.user_progress (
  id           bigint generated always as identity primary key,
  user_id      uuid not null references auth.users(id) on delete cascade,
  lesson_id    text not null,
  completed    boolean not null default false,
  completed_at timestamptz,
  unique (user_id, lesson_id)
);

alter table public.user_progress enable row level security;

create policy "Users can view their own progress"
  on public.user_progress for select
  using (auth.uid() = user_id);

create policy "Users can insert their own progress"
  on public.user_progress for insert
  with check (auth.uid() = user_id);

create policy "Users can update their own progress"
  on public.user_progress for update
  using (auth.uid() = user_id);


-- ── user_xp ─────────────────────────────────────────────────
create table if not exists public.user_xp (
  user_id       uuid primary key references auth.users(id) on delete cascade,
  xp            integer not null default 0,
  level         integer not null default 1,
  streak        integer not null default 0,
  last_activity timestamptz
);

alter table public.user_xp enable row level security;

create policy "Users can view their own XP"
  on public.user_xp for select
  using (auth.uid() = user_id);

create policy "Users can insert their own XP"
  on public.user_xp for insert
  with check (auth.uid() = user_id);

create policy "Users can update their own XP"
  on public.user_xp for update
  using (auth.uid() = user_id);


-- ── user_settings ───────────────────────────────────────────
create table if not exists public.user_settings (
  user_id       uuid primary key references auth.users(id) on delete cascade,
  theme         text not null default 'default-blue',
  language      text not null default 'en',
  notifications boolean not null default false
);

alter table public.user_settings enable row level security;

create policy "Users can view their own settings"
  on public.user_settings for select
  using (auth.uid() = user_id);

create policy "Users can insert their own settings"
  on public.user_settings for insert
  with check (auth.uid() = user_id);

create policy "Users can update their own settings"
  on public.user_settings for update
  using (auth.uid() = user_id);
