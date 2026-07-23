-- Velior v2.14.2 — Workflow guidato per le richieste GDPR
-- Eseguire dopo privacy_admin_dashboard_v2_14_1.sql.

alter table public.privacy_requests
  add column if not exists workflow_steps jsonb not null default '{}'::jsonb,
  add column if not exists archive_generated_at timestamptz,
  add column if not exists delivery_sent_at timestamptz;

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
  completed_at timestamptz,
  workflow_steps jsonb,
  archive_generated_at timestamptz,
  delivery_sent_at timestamptz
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
    r.completed_at,
    r.workflow_steps,
    r.archive_generated_at,
    r.delivery_sent_at
  from public.privacy_requests r
  join auth.users u on u.id = r.user_id
  left join public.profiles p on p.user_id = r.user_id
  order by r.created_at desc
  limit greatest(1, least(coalesce(result_limit, 500), 1000));
end;
$$;

revoke all on function public.admin_get_privacy_requests(integer) from public;
grant execute on function public.admin_get_privacy_requests(integer) to authenticated;
