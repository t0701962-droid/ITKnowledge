create or replace function public.get_active_premium_expiry()
returns timestamptz
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select current_period_end
  from public.subscriptions
  where user_id = auth.uid()
    and status = 'active'
    and current_period_end > now()
  limit 1;
$$;

revoke all on function public.get_active_premium_expiry() from public, anon;
grant execute on function public.get_active_premium_expiry() to authenticated;
