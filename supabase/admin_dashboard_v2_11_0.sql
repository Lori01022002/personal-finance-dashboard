-- VELIOR v2.11.0 - DASHBOARD AMMINISTRATORE SICURA
-- Esegui l'intero file nel SQL Editor di Supabase una sola volta.

create table if not exists public.admin_users (
  user_id uuid primary key references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);

alter table public.admin_users enable row level security;

drop policy if exists "Admin can read own role" on public.admin_users;
create policy "Admin can read own role"
on public.admin_users for select
to authenticated
using (user_id = auth.uid());

-- Autorizza esclusivamente l'account indicato.
-- Se la tua email Supabase è diversa, sostituiscila qui prima di eseguire.
insert into public.admin_users (user_id)
select id from auth.users where lower(email) = lower('lollo0202@gmail.com')
on conflict (user_id) do nothing;

create or replace function public.is_velior_admin()
returns boolean
language sql
stable
security definer
set search_path = public, auth
as $$
  select exists(select 1 from public.admin_users where user_id = auth.uid());
$$;

revoke all on function public.is_velior_admin() from public;
grant execute on function public.is_velior_admin() to authenticated;

create or replace function public.admin_get_overview()
returns jsonb
language plpgsql
security definer
set search_path = public, auth
as $$
begin
  if not public.is_velior_admin() then
    raise exception 'Accesso non autorizzato';
  end if;
  return jsonb_build_object(
    'total_users', (select count(*) from auth.users),
    'new_users_7d', (select count(*) from auth.users where created_at >= now() - interval '7 days'),
    'new_users_30d', (select count(*) from auth.users where created_at >= now() - interval '30 days'),
    'active_users_30d', (select count(*) from auth.users where last_sign_in_at >= now() - interval '30 days'),
    'total_accounts', (select count(*) from public.accounts),
    'total_transactions', (select count(*) from public.transactions),
    'recurring_transactions', (select count(*) from public.recurring_transactions where is_active = true)
  );
end;
$$;

revoke all on function public.admin_get_overview() from public;
grant execute on function public.admin_get_overview() to authenticated;

create or replace function public.admin_get_users(result_limit integer default 100)
returns table (
  id uuid,
  email text,
  first_name text,
  last_name text,
  created_at timestamptz,
  last_sign_in_at timestamptz
)
language plpgsql
security definer
set search_path = public, auth
as $$
begin
  if not public.is_velior_admin() then
    raise exception 'Accesso non autorizzato';
  end if;
  return query
  select
    u.id,
    u.email::text,
    nullif(u.raw_user_meta_data->>'first_name', '')::text,
    nullif(u.raw_user_meta_data->>'last_name', '')::text,
    u.created_at,
    u.last_sign_in_at
  from auth.users u
  order by u.created_at desc
  limit greatest(1, least(coalesce(result_limit, 100), 500));
end;
$$;

revoke all on function public.admin_get_users(integer) from public;
grant execute on function public.admin_get_users(integer) to authenticated;
