-- Admin hardening and operational tables. Apply after 002_admin_panel.sql.
-- Prevent users from changing their own role via the profile update policy.
drop policy if exists "profiles: own row update" on public.profiles;
create policy "profiles: own row update"
  on public.profiles for update to authenticated
  using (auth.uid() = id)
  with check (auth.uid() = id);
create or replace function public.protect_profile_admin_fields()
returns trigger language plpgsql security definer set search_path = public, pg_temp as $$
begin
  if auth.uid() = old.id and not coalesce((select is_admin from public.profiles where id = auth.uid()), false)
    and new.is_admin is distinct from old.is_admin then
    raise exception 'Only an administrator can change roles';
  end if;
  return new;
end; $$;
drop trigger if exists protect_profile_admin_fields on public.profiles;
create trigger protect_profile_admin_fields before update on public.profiles
for each row execute function public.protect_profile_admin_fields();

create table if not exists public.admin_logs (
 id uuid primary key default gen_random_uuid(), actor_id uuid references auth.users(id) on delete set null,
 action text not null, target_id text, details jsonb not null default '{}'::jsonb,
 created_at timestamptz not null default now()
);
alter table public.admin_logs enable row level security;
drop policy if exists "admins read admin logs" on public.admin_logs;
create policy "admins read admin logs" on public.admin_logs for select to authenticated
using (exists(select 1 from public.profiles p where p.id=auth.uid() and p.is_admin));
drop policy if exists "admins write admin logs" on public.admin_logs;
create policy "admins write admin logs" on public.admin_logs for insert to authenticated
with check (actor_id=auth.uid() and exists(select 1 from public.profiles p where p.id=auth.uid() and p.is_admin));

create or replace view public.admin_stats with (security_invoker=true) as
select (select count(*) from auth.users) total_users,
 (select count(*) from auth.users where email_confirmed_at is not null) registered_users,
 (select count(*) from public.user_xp where last_activity >= now()-interval '30 days') active_users,
 (select count(*) from public.admin_lessons) admin_lessons,
 (select count(*) from public.admin_quizzes) admin_quizzes,
 (select coalesce(sum(completed_lessons),0) from public.user_progress) total_completions,
 (select coalesce(sum(completed_quizzes),0) from public.user_progress) total_quizzes,
 (select coalesce(sum(total_xp),0) from public.user_progress) total_xp,
 (select count(*) from public.subscriptions where status='active' and current_period_end>now()) premium_users;

create or replace function public.admin_update_user(p_user_id uuid, p_is_admin boolean, p_banned boolean)
returns void language plpgsql security definer set search_path=public,auth,pg_temp as $$
begin
 if not exists(select 1 from public.profiles where id=auth.uid() and is_admin) then raise exception 'Admin access required'; end if;
 if p_user_id=auth.uid() and (p_is_admin=false or p_banned=true) then raise exception 'Cannot remove your own admin access or block yourself'; end if;
 update public.profiles set is_admin=p_is_admin where id=p_user_id;
 update auth.users set banned_until=case when p_banned then now()+interval '100 years' else null end where id=p_user_id;
 insert into public.admin_logs(actor_id,action,target_id,details) values(auth.uid(),'user.update',p_user_id::text,jsonb_build_object('is_admin',p_is_admin,'banned',p_banned));
end; $$;
revoke all on function public.admin_update_user(uuid,boolean,boolean) from public,anon;
grant execute on function public.admin_update_user(uuid,boolean,boolean) to authenticated;

grant select,insert on public.admin_logs to authenticated;
grant select on public.admin_stats to authenticated;
