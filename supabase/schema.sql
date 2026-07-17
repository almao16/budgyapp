-- Budgy schema — full feature set.
-- Run this whole file in the Supabase SQL Editor (Project -> SQL Editor -> New query).
--
-- WARNING: this file DROPS and recreates every Budgy table/function/view.
-- Only run it if you're OK losing whatever test data you already have —
-- fine for early development, NOT something to run against real user data
-- without a proper migration later.

-- ============================================================
-- Reset (safe to rerun)
-- ============================================================

drop function if exists public.start_period(numeric, integer);
drop function if exists public.start_period(text, numeric, numeric, numeric, numeric, integer, jsonb);
drop function if exists public.close_current_week();
drop function if exists public.update_debt_status();

drop view if exists public.debts_with_balance;
drop view if exists public.savings_goals_with_balance;
drop view if exists public.period_totals;

drop table if exists public.push_subscriptions cascade;
drop table if exists public.user_settings cascade;
drop table if exists public.savings_movements cascade;
drop table if exists public.savings_goals cascade;
drop table if exists public.debt_payments cascade;
drop table if exists public.debts cascade;
drop table if exists public.period_fixed_expenses cascade;
drop table if exists public.expense_templates cascade;
drop table if exists public.expenses cascade;
drop table if exists public.weeks cascade;
drop table if exists public.periods cascade;

-- ============================================================
-- Tables
-- ============================================================

create table public.periods (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  income_currency text not null default 'USD' check (income_currency in ('USD', 'VES')),
  income_amount numeric(12, 2) not null check (income_amount > 0),
  income_rate_bcv numeric(12, 4),
  income_rate_binance numeric(12, 4),
  income_usd numeric(12, 2) not null check (income_usd > 0),
  estimated_weeks integer not null check (estimated_weeks > 0),
  status text not null default 'active' check (status in ('active', 'closed')),
  started_at timestamptz not null default now(),
  closed_at timestamptz,
  check (
    (income_currency = 'USD' and income_rate_bcv is null and income_rate_binance is null and income_usd = income_amount)
    or
    (income_currency = 'VES' and income_rate_bcv is not null and income_rate_binance is not null)
  )
);
create unique index one_active_period_per_user on public.periods (user_id) where status = 'active';
create index periods_user_id_idx on public.periods (user_id);

create table public.weeks (
  id uuid primary key default gen_random_uuid(),
  period_id uuid not null references public.periods(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  week_number integer not null check (week_number > 0),
  budget numeric(12, 2) not null,
  status text not null default 'open' check (status in ('open', 'closed')),
  opened_at timestamptz not null default now(),
  closed_at timestamptz,
  final_spent numeric(12, 2),
  final_remaining numeric(12, 2),
  alerted_at timestamptz -- set by check-alerts once a "budget exhausted" push has fired, so it isn't repeated every run
);
create unique index one_open_week_per_period on public.weeks (period_id) where status = 'open';
create index weeks_period_id_idx on public.weeks (period_id);
create index weeks_user_id_idx on public.weeks (user_id);

create table public.expenses (
  id uuid primary key default gen_random_uuid(),
  week_id uuid not null references public.weeks(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  description text not null,
  category text,
  currency text not null default 'USD' check (currency in ('USD', 'VES')),
  amount numeric(12, 2) not null check (amount > 0),
  rate_bcv numeric(12, 4),
  rate_binance numeric(12, 4),
  amount_usd numeric(12, 2) not null check (amount_usd > 0),
  spent_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  check (
    (currency = 'USD' and rate_bcv is null and rate_binance is null and amount_usd = amount)
    or
    (currency = 'VES' and rate_bcv is not null and rate_binance is not null)
  )
);
create index expenses_week_id_idx on public.expenses (week_id);
create index expenses_user_id_idx on public.expenses (user_id);

create table public.expense_templates (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  category text,
  active boolean not null default true,
  currency text not null default 'USD' check (currency in ('USD', 'VES')),
  amount numeric(12, 2) not null check (amount > 0),
  created_at timestamptz not null default now()
);
create index expense_templates_user_id_idx on public.expense_templates (user_id);

create table public.period_fixed_expenses (
  id uuid primary key default gen_random_uuid(),
  period_id uuid not null references public.periods(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  template_id uuid references public.expense_templates(id) on delete set null,
  name text not null,
  category text,
  currency text not null default 'USD' check (currency in ('USD', 'VES')),
  amount numeric(12, 2) not null check (amount > 0),
  rate_bcv numeric(12, 4),
  rate_binance numeric(12, 4),
  amount_usd numeric(12, 2) not null check (amount_usd > 0),
  created_at timestamptz not null default now(),
  check (
    (currency = 'USD' and rate_bcv is null and rate_binance is null and amount_usd = amount)
    or
    (currency = 'VES' and rate_bcv is not null and rate_binance is not null)
  )
);
create index period_fixed_expenses_period_id_idx on public.period_fixed_expenses (period_id);

-- Links an expense to a planned fixed-expense line for this period (optional).
-- When set, the expense is "actual spend against a necessity budget" and is
-- excluded from the weekly discretionary total — it's tracked separately as
-- planned vs. actual per line instead.
alter table public.expenses
  add column fixed_expense_id uuid references public.period_fixed_expenses(id) on delete set null;
create index expenses_fixed_expense_id_idx on public.expenses (fixed_expense_id);

-- Extra income added to an already-active period (a gift, freelance payment,
-- refund, etc.) — NOT a new "Cobré hoy". Bumps the current open week's
-- budget immediately (see add_period_income) and is folded into total
-- income whenever a week closes and money gets redistributed.
create table public.period_income_additions (
  id uuid primary key default gen_random_uuid(),
  period_id uuid not null references public.periods(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  description text not null,
  currency text not null default 'USD' check (currency in ('USD', 'VES')),
  amount numeric(12, 2) not null check (amount > 0),
  rate_bcv numeric(12, 4),
  rate_binance numeric(12, 4),
  amount_usd numeric(12, 2) not null check (amount_usd > 0),
  created_at timestamptz not null default now(),
  check (
    (currency = 'USD' and rate_bcv is null and rate_binance is null and amount_usd = amount)
    or
    (currency = 'VES' and rate_bcv is not null and rate_binance is not null)
  )
);
create index period_income_additions_period_id_idx on public.period_income_additions (period_id);

create table public.debts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  description text not null,
  status text not null default 'active' check (status in ('active', 'paid')),
  currency text not null default 'USD' check (currency in ('USD', 'VES')),
  amount_total numeric(12, 2) not null check (amount_total > 0),
  rate_bcv numeric(12, 4),
  rate_binance numeric(12, 4),
  amount_total_usd numeric(12, 2) not null check (amount_total_usd > 0),
  created_at timestamptz not null default now(),
  check (
    (currency = 'USD' and rate_bcv is null and rate_binance is null and amount_total_usd = amount_total)
    or
    (currency = 'VES' and rate_bcv is not null and rate_binance is not null)
  )
);
create index debts_user_id_idx on public.debts (user_id);

create table public.debt_payments (
  id uuid primary key default gen_random_uuid(),
  debt_id uuid not null references public.debts(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  currency text not null default 'USD' check (currency in ('USD', 'VES')),
  amount numeric(12, 2) not null check (amount > 0),
  rate_bcv numeric(12, 4),
  rate_binance numeric(12, 4),
  amount_usd numeric(12, 2) not null check (amount_usd > 0),
  paid_at timestamptz not null default now(),
  check (
    (currency = 'USD' and rate_bcv is null and rate_binance is null and amount_usd = amount)
    or
    (currency = 'VES' and rate_bcv is not null and rate_binance is not null)
  )
);
create index debt_payments_debt_id_idx on public.debt_payments (debt_id);

create table public.savings_goals (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  target_amount_usd numeric(12, 2) check (target_amount_usd > 0),
  created_at timestamptz not null default now()
);
create index savings_goals_user_id_idx on public.savings_goals (user_id);

create table public.savings_movements (
  id uuid primary key default gen_random_uuid(),
  goal_id uuid not null references public.savings_goals(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  type text not null check (type in ('deposit', 'withdrawal')),
  currency text not null default 'USD' check (currency in ('USD', 'VES')),
  amount numeric(12, 2) not null check (amount > 0),
  rate_bcv numeric(12, 4),
  rate_binance numeric(12, 4),
  amount_usd numeric(12, 2) not null check (amount_usd > 0),
  note text,
  moved_at timestamptz not null default now(),
  check (
    (currency = 'USD' and rate_bcv is null and rate_binance is null and amount_usd = amount)
    or
    (currency = 'VES' and rate_bcv is not null and rate_binance is not null)
  )
);
create index savings_movements_goal_id_idx on public.savings_movements (goal_id);

create table public.push_subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  endpoint text not null unique,
  p256dh text not null,
  auth text not null,
  created_at timestamptz not null default now()
);
create index push_subscriptions_user_id_idx on public.push_subscriptions (user_id);

create table public.user_settings (
  user_id uuid primary key references auth.users(id) on delete cascade,
  pin_hash text,
  background_url text,
  updated_at timestamptz not null default now()
);

-- Wishlist: things to buy later. Marking one "bought" records how it was
-- paid — 'cash' (de contado / "chin chin") just marks it done, 'cashea'
-- (or any other financed purchase) auto-creates a real row in `debts` so
-- it's tracked for payments like any other debt.
create table public.wishlist_items (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  status text not null default 'pending' check (status in ('pending', 'bought')),
  currency text not null default 'USD' check (currency in ('USD', 'VES')),
  amount numeric(12, 2) not null check (amount > 0),
  rate_bcv numeric(12, 4),
  rate_binance numeric(12, 4),
  amount_usd numeric(12, 2) not null check (amount_usd > 0),
  payment_method text check (payment_method in ('cash', 'cashea')),
  debt_id uuid references public.debts(id) on delete set null,
  bought_at timestamptz,
  created_at timestamptz not null default now(),
  check (
    (currency = 'USD' and rate_bcv is null and rate_binance is null and amount_usd = amount)
    or
    (currency = 'VES' and rate_bcv is not null and rate_binance is not null)
  )
);
create index wishlist_items_user_id_idx on public.wishlist_items (user_id);

-- ============================================================
-- Row Level Security
-- Every table above follows the same "only your own rows" rule,
-- so it's applied in a loop instead of repeating 4 policies x 11 tables.
-- ============================================================

do $$
declare
  t text;
begin
  foreach t in array array[
    'periods', 'weeks', 'expenses', 'expense_templates', 'period_fixed_expenses',
    'period_income_additions', 'debts', 'debt_payments', 'savings_goals',
    'savings_movements', 'push_subscriptions', 'user_settings', 'wishlist_items'
  ]
  loop
    execute format('alter table public.%I enable row level security', t);
    execute format('grant select, insert, update, delete on public.%I to authenticated', t);
    execute format('create policy %I on public.%I for select using (auth.uid() = user_id)', t || '_select_own', t);
    execute format('create policy %I on public.%I for insert with check (auth.uid() = user_id)', t || '_insert_own', t);
    execute format('create policy %I on public.%I for update using (auth.uid() = user_id) with check (auth.uid() = user_id)', t || '_update_own', t);
    execute format('create policy %I on public.%I for delete using (auth.uid() = user_id)', t || '_delete_own', t);
  end loop;
end $$;

-- ============================================================
-- Views
-- ============================================================

create view public.debts_with_balance with (security_invoker = true) as
select d.*, d.amount_total_usd - coalesce(sum(p.amount_usd), 0) as balance_usd
from public.debts d
left join public.debt_payments p on p.debt_id = d.id
group by d.id;

create view public.savings_goals_with_balance with (security_invoker = true) as
select g.*,
  coalesce(sum(m.amount_usd) filter (where m.type = 'deposit'), 0)
    - coalesce(sum(m.amount_usd) filter (where m.type = 'withdrawal'), 0) as balance_usd
from public.savings_goals g
left join public.savings_movements m on m.goal_id = g.id
group by g.id;

create view public.period_totals with (security_invoker = true) as
select
  p.id as period_id,
  p.user_id,
  (p.income_usd + coalesce((
    select sum(amount_usd) from public.period_income_additions where period_id = p.id
  ), 0))::numeric(12, 2) as income_usd,
  coalesce((
    select sum(e.amount_usd) from public.expenses e
    join public.weeks w on w.id = e.week_id
    where w.period_id = p.id
  ), 0) as spent_usd,
  coalesce((
    select sum(amount_usd) from public.period_fixed_expenses where period_id = p.id
  ), 0) as fixed_total_usd
from public.periods p;

grant select on public.debts_with_balance to authenticated;
grant select on public.savings_goals_with_balance to authenticated;
grant select on public.period_totals to authenticated;

-- ============================================================
-- Weekly recalculation functions
-- ============================================================

-- Starts a new pay period. If the user already has an active period, it is
-- auto-closed (its open week frozen as-is) before the new one starts.
-- Fixed expenses are resolved+converted client-side (Postgres can't call the
-- exchange-rate API) and passed in as a jsonb snapshot array; they're stored
-- as a planned reference only (see period_fixed_expenses) and are NOT
-- subtracted from income — week 1's budget is the full income.
create or replace function public.start_period(
  p_income_currency text,
  p_income_amount numeric,
  p_income_rate_bcv numeric,
  p_income_rate_binance numeric,
  p_income_usd numeric,
  p_estimated_weeks integer,
  p_fixed_expenses jsonb default '[]'::jsonb
)
returns public.periods
language plpgsql
security invoker
as $$
declare
  v_uid uuid := auth.uid();
  v_old_period public.periods;
  v_old_week public.weeks;
  v_new_period public.periods;
  v_item jsonb;
begin
  if v_uid is null then
    raise exception 'not authenticated';
  end if;

  select * into v_old_period from public.periods where user_id = v_uid and status = 'active';
  if found then
    select * into v_old_week from public.weeks where period_id = v_old_period.id and status = 'open';
    if found then
      update public.weeks
      set status = 'closed',
          closed_at = now(),
          final_spent = coalesce((select sum(amount_usd) from public.expenses where week_id = v_old_week.id), 0),
          final_remaining = budget - coalesce((select sum(amount_usd) from public.expenses where week_id = v_old_week.id), 0)
      where id = v_old_week.id;
    end if;
    update public.periods set status = 'closed', closed_at = now() where id = v_old_period.id;
  end if;

  insert into public.periods (
    user_id, income_currency, income_amount, income_rate_bcv, income_rate_binance, income_usd, estimated_weeks
  )
  values (
    v_uid, p_income_currency, p_income_amount, p_income_rate_bcv, p_income_rate_binance, p_income_usd, p_estimated_weeks
  )
  returning * into v_new_period;

  for v_item in select * from jsonb_array_elements(p_fixed_expenses)
  loop
    insert into public.period_fixed_expenses (
      period_id, user_id, template_id, name, category, currency, amount, rate_bcv, rate_binance, amount_usd
    )
    values (
      v_new_period.id, v_uid,
      nullif(v_item ->> 'template_id', '')::uuid,
      v_item ->> 'name',
      v_item ->> 'category',
      v_item ->> 'currency',
      (v_item ->> 'amount')::numeric,
      nullif(v_item ->> 'rate_bcv', '')::numeric,
      nullif(v_item ->> 'rate_binance', '')::numeric,
      (v_item ->> 'amount_usd')::numeric
    );
  end loop;

  -- Fixed expenses are only a planned reference (see period_fixed_expenses) —
  -- nothing is reserved upfront. The week's budget is the full income; actual
  -- spending against a fixed category (or not) is deducted as it's logged.
  insert into public.weeks (period_id, user_id, week_number, budget)
  values (v_new_period.id, v_uid, 1, p_income_usd / p_estimated_weeks);

  return v_new_period;
end;
$$;

-- Freezes the current open week and opens the next one, splitting whatever
-- money remains in the period (income minus ALL actual spending so far —
-- expenses tagged to a fixed-expense line count too, they're not reserved
-- separately) across however many weeks are left (floored at 1, so the
-- period just keeps extending).
create or replace function public.close_current_week()
returns public.weeks
language plpgsql
security invoker
as $$
declare
  v_uid uuid := auth.uid();
  v_period public.periods;
  v_week public.weeks;
  v_week_spent numeric(12, 2);
  v_period_spent numeric(12, 2);
  v_income_additions numeric(12, 2);
  v_remaining_money numeric(12, 2);
  v_closed_count integer;
  v_remaining_weeks integer;
  v_new_week public.weeks;
begin
  if v_uid is null then raise exception 'not authenticated'; end if;

  select * into v_period from public.periods where user_id = v_uid and status = 'active';
  if not found then raise exception 'no active period'; end if;

  select * into v_week from public.weeks where period_id = v_period.id and status = 'open';
  if not found then raise exception 'no open week'; end if;

  select coalesce(sum(amount_usd), 0) into v_week_spent from public.expenses where week_id = v_week.id;

  update public.weeks
  set status = 'closed', closed_at = now(),
      final_spent = v_week_spent,
      final_remaining = v_week.budget - v_week_spent
  where id = v_week.id;

  select coalesce(sum(e.amount_usd), 0) into v_period_spent
  from public.expenses e join public.weeks w on w.id = e.week_id
  where w.period_id = v_period.id;

  select coalesce(sum(amount_usd), 0) into v_income_additions
  from public.period_income_additions where period_id = v_period.id;

  v_remaining_money := v_period.income_usd + v_income_additions - v_period_spent;

  select count(*) into v_closed_count from public.weeks where period_id = v_period.id and status = 'closed';
  v_remaining_weeks := greatest(v_period.estimated_weeks - v_closed_count, 1);

  insert into public.weeks (period_id, user_id, week_number, budget)
  values (v_period.id, v_uid, v_week.week_number + 1, v_remaining_money / v_remaining_weeks)
  returning * into v_new_week;

  return v_new_week;
end;
$$;

-- Adds extra income (not a new "Cobré hoy") to the active period. Bumps the
-- currently open week's budget immediately so it's usable right away.
create or replace function public.add_period_income(
  p_description text,
  p_currency text,
  p_amount numeric,
  p_rate_bcv numeric,
  p_rate_binance numeric,
  p_amount_usd numeric
)
returns public.period_income_additions
language plpgsql
security invoker
as $$
declare
  v_uid uuid := auth.uid();
  v_period public.periods;
  v_week public.weeks;
  v_addition public.period_income_additions;
begin
  if v_uid is null then raise exception 'not authenticated'; end if;

  select * into v_period from public.periods where user_id = v_uid and status = 'active';
  if not found then raise exception 'no active period'; end if;

  select * into v_week from public.weeks where period_id = v_period.id and status = 'open';
  if not found then raise exception 'no open week'; end if;

  insert into public.period_income_additions (
    period_id, user_id, description, currency, amount, rate_bcv, rate_binance, amount_usd
  )
  values (
    v_period.id, v_uid, p_description, p_currency, p_amount, p_rate_bcv, p_rate_binance, p_amount_usd
  )
  returning * into v_addition;

  update public.weeks set budget = budget + p_amount_usd where id = v_week.id;

  return v_addition;
end;
$$;

grant execute on function public.start_period(text, numeric, numeric, numeric, numeric, integer, jsonb) to authenticated;
grant execute on function public.close_current_week() to authenticated;
grant execute on function public.add_period_income(text, text, numeric, numeric, numeric, numeric) to authenticated;

-- ============================================================
-- Debts: auto-mark paid once fully covered by payments
-- ============================================================

create or replace function public.update_debt_status()
returns trigger
language plpgsql
security invoker
as $$
declare
  v_debt_id uuid := coalesce(new.debt_id, old.debt_id);
  v_balance numeric(12, 2);
begin
  select d.amount_total_usd - coalesce(sum(p.amount_usd), 0)
  into v_balance
  from public.debts d
  left join public.debt_payments p on p.debt_id = d.id
  where d.id = v_debt_id
  group by d.id;

  update public.debts
  set status = case when v_balance <= 0 then 'paid' else 'active' end
  where id = v_debt_id;

  return coalesce(new, old);
end;
$$;

create trigger debt_payments_update_status
after insert or delete on public.debt_payments
for each row execute function public.update_debt_status();

-- Also recompute status if the debt's own total is edited (e.g. correcting
-- a typo) after payments were already made against it.
create or replace function public.update_debt_status_on_edit()
returns trigger
language plpgsql
security invoker
as $$
declare
  v_balance numeric(12, 2);
begin
  select new.amount_total_usd - coalesce(sum(p.amount_usd), 0)
  into v_balance
  from public.debt_payments p
  where p.debt_id = new.id;

  new.status := case when v_balance <= 0 then 'paid' else 'active' end;
  return new;
end;
$$;

create trigger debts_update_status_on_edit
before update of amount_total_usd on public.debts
for each row execute function public.update_debt_status_on_edit();

-- ============================================================
-- Push notification scheduling (cron -> Edge Function) is added
-- separately, after the check-alerts Edge Function is deployed —
-- see supabase/notifications-cron.sql.
-- ============================================================

-- ============================================================
-- Storage: per-user custom background images
-- Public bucket (simplest — a public URL can be used directly as a CSS
-- background, no signed-URL refresh needed) but write access is still
-- locked down: each user can only manage files under their own
-- "<user_id>/..." folder. Not sensitive data, so public read is an
-- acceptable tradeoff for a decorative wallpaper.
-- ============================================================

insert into storage.buckets (id, name, public)
values ('backgrounds', 'backgrounds', true)
on conflict (id) do nothing;

drop policy if exists "backgrounds_select_public" on storage.objects;
create policy "backgrounds_select_public" on storage.objects
  for select
  using (bucket_id = 'backgrounds');

drop policy if exists "backgrounds_insert_own" on storage.objects;
create policy "backgrounds_insert_own" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'backgrounds' and (storage.foldername(name))[1] = auth.uid()::text);

drop policy if exists "backgrounds_update_own" on storage.objects;
create policy "backgrounds_update_own" on storage.objects
  for update to authenticated
  using (bucket_id = 'backgrounds' and (storage.foldername(name))[1] = auth.uid()::text);

drop policy if exists "backgrounds_delete_own" on storage.objects;
create policy "backgrounds_delete_own" on storage.objects
  for delete to authenticated
  using (bucket_id = 'backgrounds' and (storage.foldername(name))[1] = auth.uid()::text);
