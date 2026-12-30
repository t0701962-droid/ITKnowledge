create table public.subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references auth.users(id) on delete cascade,
  status text not null default 'active' check (status in ('active', 'expired')),
  recurring_profile_id text,
  current_period_start timestamptz not null,
  current_period_end timestamptz not null,
  next_billing_at timestamptz,
  cancel_at_period_end boolean not null default false,
  renewal_in_progress boolean not null default false,
  renewal_claimed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (current_period_end > current_period_start)
);

create table public.payments (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  subscription_id uuid references public.subscriptions(id) on delete set null,
  kind text not null check (kind in ('initial', 'renewal')),
  status text not null default 'pending' check (status in ('pending', 'successful', 'failed')),
  amount_minor integer not null check (amount_minor > 0),
  currency text not null check (currency ~ '^[A-Z]{3}$'),
  provider_order_id text not null unique,
  provider_payment_id text unique,
  checkout_url text,
  billing_period_end timestamptz,
  created_at timestamptz not null default now(),
  finalized_at timestamptz,
  check (
    (kind = 'initial' and billing_period_end is null)
    or (kind = 'renewal' and subscription_id is not null and billing_period_end is not null)
  )
);

create unique index payments_one_renewal_per_period
  on public.payments (subscription_id, billing_period_end)
  where kind = 'renewal';
create unique index payments_one_pending_initial_per_user
  on public.payments (user_id)
  where kind = 'initial' and status = 'pending';
create index payments_user_history on public.payments (user_id, created_at desc);
create index subscriptions_due_renewals
  on public.subscriptions (next_billing_at)
  where status = 'active' and cancel_at_period_end = false;

alter table public.subscriptions enable row level security;
alter table public.payments enable row level security;

grant select on public.subscriptions, public.payments to authenticated;
grant all on public.subscriptions, public.payments to service_role;

create policy "Users can read their own subscription"
  on public.subscriptions for select to authenticated
  using (auth.uid() = user_id);

create policy "Users can read their own payment history"
  on public.payments for select to authenticated
  using (auth.uid() = user_id);

create or replace function public.apply_freedompay_result(
  p_order_id uuid,
  p_provider_payment_id text,
  p_success boolean,
  p_amount_minor integer,
  p_currency text,
  p_recurring_profile_id text default null
)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  payment_row public.payments%rowtype;
  subscription_row public.subscriptions%rowtype;
  period_start timestamptz;
  period_end timestamptz;
begin
  if p_provider_payment_id is null or btrim(p_provider_payment_id) = ''
    or p_success is null or p_amount_minor is null or p_currency is null then
    raise exception 'Payment result is incomplete';
  end if;

  select * into payment_row
  from public.payments
  where id = p_order_id and provider_order_id = p_order_id::text
  for update;

  if not found then
    raise exception 'Payment order was not found';
  end if;

  if payment_row.amount_minor <> p_amount_minor or payment_row.currency <> p_currency then
    raise exception 'Payment amount or currency does not match the order';
  end if;

  if payment_row.status <> 'pending' then
    if payment_row.provider_payment_id = p_provider_payment_id then
      return jsonb_build_object('duplicate', true, 'status', payment_row.status);
    end if;
    raise exception 'Payment order already has a different final transaction';
  end if;

  if exists (
    select 1 from public.payments
    where provider_payment_id = p_provider_payment_id and id <> payment_row.id
  ) then
    raise exception 'Provider transaction is already assigned to another order';
  end if;

  if not p_success then
    update public.payments
    set status = 'failed',
        provider_payment_id = p_provider_payment_id,
        finalized_at = now()
    where id = payment_row.id;

    if payment_row.kind = 'renewal' then
      update public.subscriptions
      set renewal_in_progress = false,
          renewal_claimed_at = null,
          next_billing_at = null,
          updated_at = now()
      where id = payment_row.subscription_id;
    end if;

    return jsonb_build_object('duplicate', false, 'status', 'failed');
  end if;

  if payment_row.kind = 'initial' then
    period_start := now();
    period_end := period_start + interval '1 month';
    insert into public.subscriptions (
      user_id, status, recurring_profile_id, current_period_start,
      current_period_end, next_billing_at, renewal_in_progress
    ) values (
      payment_row.user_id, 'active', p_recurring_profile_id, period_start,
      period_end, period_end - interval '1 day', false
    )
    on conflict (user_id) do update set
      status = 'active',
      recurring_profile_id = excluded.recurring_profile_id,
      current_period_start = excluded.current_period_start,
      current_period_end = excluded.current_period_end,
      next_billing_at = excluded.next_billing_at,
      cancel_at_period_end = false,
      renewal_in_progress = false,
      renewal_claimed_at = null,
      updated_at = now()
    returning * into subscription_row;
  else
    select * into subscription_row
    from public.subscriptions
    where id = payment_row.subscription_id
    for update;

    if not found or subscription_row.status <> 'active' or subscription_row.cancel_at_period_end then
      raise exception 'Subscription is not eligible for renewal';
    end if;

    period_start := greatest(subscription_row.current_period_end, now());
    period_end := period_start + interval '1 month';
    update public.subscriptions
    set current_period_start = period_start,
        current_period_end = period_end,
        next_billing_at = period_end - interval '1 day',
        renewal_in_progress = false,
        renewal_claimed_at = null,
        updated_at = now()
    where id = subscription_row.id
    returning * into subscription_row;
  end if;

  update public.payments
  set status = 'successful',
      provider_payment_id = p_provider_payment_id,
      subscription_id = subscription_row.id,
      finalized_at = now()
  where id = payment_row.id;

  return jsonb_build_object(
    'duplicate', false,
    'status', 'successful',
    'subscription_id', subscription_row.id,
    'current_period_end', subscription_row.current_period_end
  );
end;
$$;

revoke all on function public.apply_freedompay_result(uuid, text, boolean, integer, text, text)
  from public, anon, authenticated;
grant execute on function public.apply_freedompay_result(uuid, text, boolean, integer, text, text)
  to service_role;

create or replace function public.claim_due_subscriptions()
returns setof public.subscriptions
language sql
security definer
set search_path = public, pg_temp
as $$
  with due as (
    select id
    from public.subscriptions
    where status = 'active'
      and cancel_at_period_end = false
      and recurring_profile_id is not null
      and next_billing_at <= now()
      and (
        renewal_in_progress = false
        or renewal_claimed_at < now() - interval '20 minutes'
      )
    order by next_billing_at
    limit 25
    for update skip locked
  )
  update public.subscriptions as subscription
  set renewal_in_progress = true,
      renewal_claimed_at = now(),
      updated_at = now()
  from due
  where subscription.id = due.id
  returning subscription.*;
$$;

revoke all on function public.claim_due_subscriptions() from public, anon, authenticated;
grant execute on function public.claim_due_subscriptions() to service_role;
