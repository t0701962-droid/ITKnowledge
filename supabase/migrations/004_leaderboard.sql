-- Leaderboard backend for the existing Supabase project.
-- Weekly/monthly history begins when this migration is applied; older XP is
-- available as all-time totals but cannot be reconstructed into periods.
create table if not exists public.xp_events (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  reward_key text not null,
  reward_type text not null check (reward_type in ('lesson','quiz','perfect','challenge','game','achievement','path')),
  xp integer not null check (xp > 0),
  created_at timestamptz not null default now(),
  unique(user_id, reward_key)
);
alter table public.xp_events enable row level security;
revoke all on public.xp_events from anon, authenticated;

-- Rewards are derived from an allowlist on the server. XP amount is never
-- accepted from the browser, and the unique key makes retries idempotent.
create or replace function public.award_xp(p_reward_key text, p_reward_type text)
returns jsonb language plpgsql security definer set search_path=public,auth,pg_temp as $$
declare v_xp integer; v_user uuid := auth.uid(); v_inserted integer;
begin
 if v_user is null then raise exception 'Authentication required'; end if;
 if length(p_reward_key) not between 3 and 160 then raise exception 'Invalid reward key'; end if;
 v_xp := case p_reward_type
  when 'lesson' then 25 when 'quiz' then 10 when 'perfect' then 50
  when 'challenge' then 30 when 'game' then 20 when 'path' then 100
  when 'achievement' then 10 else null end;
 if v_xp is null then raise exception 'Invalid reward type'; end if;
 insert into public.xp_events(user_id,reward_key,reward_type,xp)
 values(v_user,p_reward_key,p_reward_type,v_xp) on conflict(user_id,reward_key) do nothing;
 get diagnostics v_inserted = row_count;
 if v_inserted > 0 then
  update public.user_xp set xp=xp+v_xp, last_activity=now() where user_id=v_user;
  update public.user_progress set total_xp=total_xp+v_xp, updated_at=now() where user_id=v_user;
 end if;
 return jsonb_build_object('awarded',v_inserted>0,'xp',case when v_inserted>0 then v_xp else 0 end);
end; $$;
revoke all on function public.award_xp(text,text) from public,anon;
grant execute on function public.award_xp(text,text) to authenticated;

-- Disable direct client writes to authoritative XP totals. Other user
-- progress counters remain under their existing policies.
-- Permit existing sync for non-XP fields while guarding XP columns themselves.
create or replace function public.protect_client_xp_totals()
returns trigger language plpgsql set search_path=public,pg_temp as $$
begin
 if current_user not in ('postgres','supabase_admin') then
  if tg_table_name='user_xp' and new.xp is distinct from old.xp then
   raise exception 'XP totals can only be changed by trusted server functions';
  end if;
  if tg_table_name='user_progress' and new.total_xp is distinct from old.total_xp then
   raise exception 'XP totals can only be changed by trusted server functions';
  end if;
 end if;
 return new;
end; $$;
drop trigger if exists protect_client_user_xp on public.user_xp;
create trigger protect_client_user_xp before update on public.user_xp
for each row execute function public.protect_client_xp_totals();
drop trigger if exists protect_client_progress_xp on public.user_progress;
create trigger protect_client_progress_xp before update on public.user_progress
for each row execute function public.protect_client_xp_totals();

create or replace function public.get_leaderboard(p_period text default 'all', p_limit integer default 50)
returns table(rank bigint, user_id uuid, username text, xp bigint, lessons bigint, quizzes bigint, is_me boolean)
language plpgsql stable security definer set search_path=public,auth,pg_temp as $$
begin
 if p_period not in ('all','weekly','monthly') then raise exception 'Invalid period'; end if;
 return query
 with totals as (
  select e.user_id, sum(e.xp)::bigint score,
    count(*) filter(where e.reward_type='lesson')::bigint lessons,
    count(*) filter(where e.reward_type in ('quiz','perfect'))::bigint quizzes
  from public.xp_events e
  where (p_period='all' or (p_period='weekly' and e.created_at >= date_trunc('week',now()))
    or (p_period='monthly' and e.created_at >= date_trunc('month',now())))
  group by e.user_id
 ), ranked as (
  select row_number() over(order by t.score desc, t.user_id) pos, t.user_id, t.score,
    t.lessons,t.quizzes from totals t
 )
 select r.pos,r.user_id,coalesce(nullif(p.username,''),'Learner'),r.score,r.lessons,r.quizzes,r.user_id=auth.uid()
 from ranked r join public.profiles p on p.id=r.user_id
 where r.pos <= greatest(1,least(p_limit,100)) or r.user_id=auth.uid()
 order by r.pos;
end; $$;
revoke all on function public.get_leaderboard(text,integer) from public,anon;
grant execute on function public.get_leaderboard(text,integer) to authenticated;

create or replace function public.get_leaderboard_me(p_period text default 'all')
returns table(rank bigint, user_id uuid, username text, xp bigint, lessons bigint, quizzes bigint, is_me boolean)
language sql stable security definer set search_path=public,auth,pg_temp as $$
 select * from public.get_leaderboard(p_period,1000000) where user_id=auth.uid();
$$;
revoke all on function public.get_leaderboard_me(text) from public,anon;
grant execute on function public.get_leaderboard_me(text) to authenticated;
