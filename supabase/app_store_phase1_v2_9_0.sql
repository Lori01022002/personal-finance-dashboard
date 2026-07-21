-- Velior v2.9.0 - Preparazione App Store
-- Eseguire una sola volta nel SQL Editor di Supabase.

begin;

alter table public.profiles
  add column if not exists accepted_terms_at timestamptz,
  add column if not exists privacy_acknowledged_at timestamptz,
  add column if not exists terms_version text not null default '2026-07-21',
  add column if not exists privacy_version text not null default '2026-07-21';

create or replace function public.handle_new_user_profile()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  insert into public.profiles (user_id, first_name, last_name, birth_year, accepted_terms_at, privacy_acknowledged_at)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'first_name', ''),
    coalesce(new.raw_user_meta_data ->> 'last_name', ''),
    case when (new.raw_user_meta_data ->> 'birth_year') ~ '^[0-9]{4}$' then (new.raw_user_meta_data ->> 'birth_year')::integer else null end,
    case when new.raw_user_meta_data ? 'accepted_terms_at' then (new.raw_user_meta_data ->> 'accepted_terms_at')::timestamptz else null end,
    case when new.raw_user_meta_data ? 'privacy_acknowledged_at' then (new.raw_user_meta_data ->> 'privacy_acknowledged_at')::timestamptz else null end
  )
  on conflict (user_id) do update set
    first_name = excluded.first_name,
    last_name = excluded.last_name,
    birth_year = excluded.birth_year,
    accepted_terms_at = coalesce(public.profiles.accepted_terms_at, excluded.accepted_terms_at),
    privacy_acknowledged_at = coalesce(public.profiles.privacy_acknowledged_at, excluded.privacy_acknowledged_at);
  return new;
end;
$$;

create or replace function public.delete_user_account()
returns void
language plpgsql
security definer
set search_path = public, auth
as $$
declare
  current_user_id uuid := auth.uid();
begin
  if current_user_id is null then
    raise exception 'Utente non autenticato';
  end if;
  delete from auth.users where id = current_user_id;
end;
$$;

revoke all on function public.delete_user_account() from public;
grant execute on function public.delete_user_account() to authenticated;

commit;
