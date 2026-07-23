-- Velior v2.14.0 — Centro Privacy e richieste GDPR
create extension if not exists pgcrypto;

create table if not exists public.privacy_consents (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  consent_type text not null check (consent_type in ('terms','privacy','marketing','cookies')),
  granted boolean not null,
  policy_version text not null,
  source text not null default 'privacy_center',
  created_at timestamptz not null default now()
);

create index if not exists privacy_consents_user_created_idx on public.privacy_consents(user_id, created_at desc);
alter table public.privacy_consents enable row level security;

drop policy if exists "Users read own privacy consents" on public.privacy_consents;
create policy "Users read own privacy consents" on public.privacy_consents for select using (auth.uid() = user_id);
drop policy if exists "Users insert own privacy consents" on public.privacy_consents;
create policy "Users insert own privacy consents" on public.privacy_consents for insert with check (auth.uid() = user_id);

create table if not exists public.privacy_requests (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  request_type text not null check (request_type in ('access','portability','rectification','restriction','deletion')),
  status text not null default 'submitted' check (status in ('submitted','processing','completed','rejected')),
  admin_note text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  completed_at timestamptz
);

create index if not exists privacy_requests_user_created_idx on public.privacy_requests(user_id, created_at desc);
alter table public.privacy_requests enable row level security;

drop policy if exists "Users read own privacy requests" on public.privacy_requests;
create policy "Users read own privacy requests" on public.privacy_requests for select using (auth.uid() = user_id);
drop policy if exists "Users create own privacy requests" on public.privacy_requests;
create policy "Users create own privacy requests" on public.privacy_requests for insert with check (auth.uid() = user_id and status = 'submitted');

-- Gli amministratori vengono riconosciuti dalla tabella admin_users già introdotta nella v2.11.0.
drop policy if exists "Admins read all privacy requests" on public.privacy_requests;
create policy "Admins read all privacy requests" on public.privacy_requests for select using (
  exists (select 1 from public.admin_users a where a.user_id = auth.uid())
);
drop policy if exists "Admins update privacy requests" on public.privacy_requests;
create policy "Admins update privacy requests" on public.privacy_requests for update using (
  exists (select 1 from public.admin_users a where a.user_id = auth.uid())
) with check (
  exists (select 1 from public.admin_users a where a.user_id = auth.uid())
);

create or replace function public.set_privacy_request_updated_at()
returns trigger language plpgsql security invoker as $$
begin new.updated_at = now(); return new; end; $$;

drop trigger if exists privacy_requests_set_updated_at on public.privacy_requests;
create trigger privacy_requests_set_updated_at before update on public.privacy_requests
for each row execute function public.set_privacy_request_updated_at();
