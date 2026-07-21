-- Finance OS v2.6 - movimenti ricorrenti
-- Eseguire una sola volta nel SQL Editor di Supabase.
-- Migration non distruttiva.

begin;

create table if not exists public.recurring_transactions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  account_id uuid not null references public.accounts(id) on delete cascade,
  category_id uuid references public.categories(id) on delete set null,
  kind text not null check (kind in ('income','expense')),
  amount numeric(14,2) not null check (amount > 0),
  description text,
  frequency text not null check (frequency in ('weekly','monthly','yearly')),
  start_date date not null,
  next_run_date date not null,
  end_date date,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (end_date is null or end_date >= start_date)
);

alter table public.transactions add column if not exists recurring_transaction_id uuid references public.recurring_transactions(id) on delete set null;
create unique index if not exists transactions_recurring_occurrence_unique on public.transactions(recurring_transaction_id, transaction_date) where recurring_transaction_id is not null;
create index if not exists recurring_transactions_user_next_idx on public.recurring_transactions(user_id, is_active, next_run_date);

alter table public.recurring_transactions enable row level security;
drop policy if exists "recurring_select_own" on public.recurring_transactions;
create policy "recurring_select_own" on public.recurring_transactions for select using (auth.uid() = user_id);
drop policy if exists "recurring_insert_own" on public.recurring_transactions;
create policy "recurring_insert_own" on public.recurring_transactions for insert with check (auth.uid() = user_id);
drop policy if exists "recurring_update_own" on public.recurring_transactions;
create policy "recurring_update_own" on public.recurring_transactions for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
drop policy if exists "recurring_delete_own" on public.recurring_transactions;
create policy "recurring_delete_own" on public.recurring_transactions for delete using (auth.uid() = user_id);

commit;
