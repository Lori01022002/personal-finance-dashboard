-- Velior v2.10.3 — registro tecnico per gli avvisi di nuovo accesso.
-- Esegui questo file una sola volta nel SQL Editor di Supabase.

create table if not exists public.login_security_events (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  device_hash text not null,
  device_label text not null default 'Dispositivo sconosciuto',
  user_agent text,
  ip_address text,
  country text,
  created_at timestamptz not null default now()
);

create index if not exists login_security_events_user_device_created_idx
  on public.login_security_events (user_id, device_hash, created_at desc);

alter table public.login_security_events enable row level security;

-- Nessuna policy per anon/authenticated: la tabella è leggibile e scrivibile
-- soltanto dalla Edge Function tramite service_role.
revoke all on table public.login_security_events from anon, authenticated;
