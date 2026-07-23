-- Velior v2.14.1 — Gestione richieste Privacy nella dashboard amministratore
-- Eseguire dopo admin_dashboard_v2_11_0.sql e privacy_center_v2_14_0.sql.

create or replace function public.admin_get_privacy_requests(result_limit integer default 500)
returns table (
  id uuid,
  user_id uuid,
  user_email text,
  first_name text,
  last_name text,
  request_type text,
  status text,
  admin_note text,
  created_at timestamptz,
  updated_at timestamptz,
  completed_at timestamptz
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
    r.id,
    r.user_id,
    u.email::text,
    coalesce(u.raw_user_meta_data ->> 'first_name', p.first_name)::text,
    coalesce(u.raw_user_meta_data ->> 'last_name', p.last_name)::text,
    r.request_type,
    r.status,
    r.admin_note,
    r.created_at,
    r.updated_at,
    r.completed_at
  from public.privacy_requests r
  join auth.users u on u.id = r.user_id
  left join public.profiles p on p.user_id = r.user_id
  order by r.created_at desc
  limit greatest(1, least(coalesce(result_limit, 500), 1000));
end;
$$;

revoke all on function public.admin_get_privacy_requests(integer) from public;
grant execute on function public.admin_get_privacy_requests(integer) to authenticated;
