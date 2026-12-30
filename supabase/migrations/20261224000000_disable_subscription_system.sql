-- Disable subscription and payment operations without deleting historical rows.
drop function if exists public.get_active_premium_expiry();
drop function if exists public.apply_freedompay_result(uuid, text, boolean, integer, text, text);
drop function if exists public.claim_due_subscriptions();

-- Preserve records, but remove browser access to billing history and status.
drop policy if exists "Users can read their own subscription" on public.subscriptions;
drop policy if exists "Users can read their own payment history" on public.payments;
revoke all on public.subscriptions, public.payments from anon, authenticated, service_role;

-- Keep admin analytics operational without querying subscription tables.
create or replace view public.admin_stats with (security_invoker = true) as
select (select count(*) from auth.users) total_users,
 (select count(*) from auth.users where email_confirmed_at is not null) registered_users,
 (select count(*) from public.user_xp where last_activity >= now()-interval '30 days') active_users,
 (select count(*) from public.admin_lessons) admin_lessons,
 (select count(*) from public.admin_quizzes) admin_quizzes,
 (select coalesce(sum(completed_lessons),0) from public.user_progress) total_completions,
 (select coalesce(sum(completed_quizzes),0) from public.user_progress) total_quizzes,
 (select coalesce(sum(total_xp),0) from public.user_progress) total_xp;
