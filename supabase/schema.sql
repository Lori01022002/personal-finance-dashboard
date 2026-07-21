-- Finance OS v0.2.0
-- ATTENZIONE: questa migration ricrea le sole tabelle finanziarie.
-- Non elimina gli utenti di Supabase Auth.

begin;

-- Rimuove le tabelle provvisorie create durante la fase iniziale.
drop table if exists public.transactions cascade;
drop table if exists public.accounts cascade;
drop table if exists public.categories cascade;

create extension if not exists pgcrypto;

create table public.accounts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null check (char_length(trim(name)) between 1 and 80),
  type text not null default 'bank' check (type in ('bank','cash','debit_card','credit_card','savings','investment')),
  currency text not null default 'EUR' check (char_length(currency) = 3),
  opening_balance numeric(14,2) not null default 0,
  is_archived boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.categories (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null check (char_length(trim(name)) between 1 and 60),
  kind text not null check (kind in ('income','expense')),
  icon text,
  color text,
  is_system boolean not null default false,
  created_at timestamptz not null default now(),
  unique (user_id, kind, name)
);

create table public.transactions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  account_id uuid not null references public.accounts(id) on delete cascade,
  category_id uuid references public.categories(id) on delete set null,
  kind text not null check (kind in ('income','expense')),
  amount numeric(14,2) not null check (amount > 0),
  description text,
  transaction_date date not null default current_date,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index accounts_user_id_idx on public.accounts(user_id);
create index transactions_user_id_date_idx on public.transactions(user_id, transaction_date desc, created_at desc);
create index transactions_account_id_idx on public.transactions(account_id);
create index categories_user_id_idx on public.categories(user_id);

create or replace function public.set_updated_at()
returns trigger
language plpgsql
security invoker
set search_path = public
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger accounts_set_updated_at
before update on public.accounts
for each row execute function public.set_updated_at();

create trigger transactions_set_updated_at
before update on public.transactions
for each row execute function public.set_updated_at();

alter table public.accounts enable row level security;
alter table public.categories enable row level security;
alter table public.transactions enable row level security;

create policy "accounts_select_own" on public.accounts
for select using (auth.uid() = user_id);
create policy "accounts_insert_own" on public.accounts
for insert with check (auth.uid() = user_id);
create policy "accounts_update_own" on public.accounts
for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "accounts_delete_own" on public.accounts
for delete using (auth.uid() = user_id);

create policy "categories_select_own" on public.categories
for select using (auth.uid() = user_id);
create policy "categories_insert_own" on public.categories
for insert with check (auth.uid() = user_id);
create policy "categories_update_own" on public.categories
for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "categories_delete_own" on public.categories
for delete using (auth.uid() = user_id);

create policy "transactions_select_own" on public.transactions
for select using (auth.uid() = user_id);
create policy "transactions_insert_own" on public.transactions
for insert with check (
  auth.uid() = user_id
  and exists (
    select 1 from public.accounts a
    where a.id = account_id and a.user_id = auth.uid()
  )
);
create policy "transactions_update_own" on public.transactions
for update using (auth.uid() = user_id)
with check (
  auth.uid() = user_id
  and exists (
    select 1 from public.accounts a
    where a.id = account_id and a.user_id = auth.uid()
  )
);
create policy "transactions_delete_own" on public.transactions
for delete using (auth.uid() = user_id);

commit;
