-- Velior v2.15.1 — completamento operativo richieste GDPR
-- Eseguire dopo privacy_export_v2_14_3.sql.

alter table public.profiles
  add column if not exists processing_restricted_at timestamptz,
  add column if not exists processing_restriction_reason text;

create table if not exists public.privacy_action_log (
  id uuid primary key default gen_random_uuid(),
  request_id uuid not null references public.privacy_requests(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  admin_user_id uuid not null references auth.users(id),
  action_type text not null,
  action_details jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

alter table public.privacy_action_log enable row level security;

drop policy if exists "Admins read privacy action log" on public.privacy_action_log;
create policy "Admins read privacy action log" on public.privacy_action_log
for select using (public.is_velior_admin());

drop function if exists public.admin_get_privacy_requests(integer);

create function public.admin_get_privacy_requests(result_limit integer default 500)
returns table (
  id uuid,
  user_id uuid,
  user_email text,
  first_name text,
  last_name text,
  birth_year integer,
  request_type text,
  status text,
  admin_note text,
  created_at timestamptz,
  updated_at timestamptz,
  completed_at timestamptz,
  workflow_steps jsonb,
  archive_generated_at timestamptz,
  delivery_sent_at timestamptz,
  processing_restricted_at timestamptz,
  restriction_reason text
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
    coalesce(nullif(u.raw_user_meta_data ->> 'first_name', ''), p.first_name)::text,
    coalesce(nullif(u.raw_user_meta_data ->> 'last_name', ''), p.last_name)::text,
    p.birth_year,
    r.request_type,
    r.status,
    r.admin_note,
    r.created_at,
    r.updated_at,
    r.completed_at,
    r.workflow_steps,
    r.archive_generated_at,
    r.delivery_sent_at,
    p.processing_restricted_at,
    p.processing_restriction_reason
  from public.privacy_requests r
  join auth.users u on u.id = r.user_id
  left join public.profiles p on p.user_id = r.user_id
  order by r.created_at desc
  limit greatest(1, least(coalesce(result_limit, 500), 1000));
end;
$$;

revoke all on function public.admin_get_privacy_requests(integer) from public;
grant execute on function public.admin_get_privacy_requests(integer) to authenticated;

create or replace function public.admin_generate_gdpr_export(target_request_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = public, auth
as $$
declare
  target_request public.privacy_requests%rowtype;
  target_user auth.users%rowtype;
  result jsonb;
begin
  if not public.is_velior_admin() then
    raise exception 'Accesso non autorizzato';
  end if;

  select * into target_request
  from public.privacy_requests
  where id = target_request_id;

  if not found then raise exception 'Richiesta privacy non trovata'; end if;
  if target_request.request_type not in ('portability', 'access') then
    raise exception 'Lo ZIP è disponibile solo per richieste di portabilità o accesso ai dati';
  end if;

  select * into target_user from auth.users where id = target_request.user_id;
  if not found then raise exception 'Utente non trovato'; end if;

  result := jsonb_build_object(
    'generated_at', now(),
    'request_id', target_request.id,
    'user', jsonb_build_object(
      'id', target_user.id,
      'email', target_user.email,
      'created_at', target_user.created_at,
      'last_sign_in_at', target_user.last_sign_in_at,
      'email_confirmed_at', target_user.email_confirmed_at
    ),
    'profile', (select to_jsonb(p) - 'id' - 'user_id' from public.profiles p where p.user_id = target_request.user_id limit 1),
    'accounts', coalesce((select jsonb_agg(to_jsonb(a) - 'user_id' order by a.created_at) from public.accounts a where a.user_id = target_request.user_id), '[]'::jsonb),
    'categories', coalesce((select jsonb_agg(to_jsonb(c) - 'user_id' order by c.created_at) from public.categories c where c.user_id = target_request.user_id), '[]'::jsonb),
    'transactions', coalesce((select jsonb_agg(to_jsonb(t) - 'user_id' order by t.transaction_date, t.created_at) from public.transactions t where t.user_id = target_request.user_id), '[]'::jsonb),
    'recurring_transactions', coalesce((select jsonb_agg(to_jsonb(rt) - 'user_id' order by rt.created_at) from public.recurring_transactions rt where rt.user_id = target_request.user_id), '[]'::jsonb),
    'categorization_rules', coalesce((select jsonb_agg(to_jsonb(cr) - 'user_id' order by cr.created_at) from public.categorization_rules cr where cr.user_id = target_request.user_id), '[]'::jsonb),
    'privacy_consents', coalesce((select jsonb_agg(to_jsonb(pc) - 'user_id' order by pc.created_at) from public.privacy_consents pc where pc.user_id = target_request.user_id), '[]'::jsonb),
    'privacy_requests', coalesce((select jsonb_agg((to_jsonb(pr) - 'user_id' - 'admin_note' - 'workflow_steps') order by pr.created_at) from public.privacy_requests pr where pr.user_id = target_request.user_id), '[]'::jsonb)
  );

  insert into public.privacy_action_log(request_id, user_id, admin_user_id, action_type, action_details)
  values (target_request.id, target_request.user_id, auth.uid(), 'gdpr_export_generated', jsonb_build_object('request_type', target_request.request_type));

  return result;
end;
$$;

revoke all on function public.admin_generate_gdpr_export(uuid) from public;
grant execute on function public.admin_generate_gdpr_export(uuid) to authenticated;

create or replace function public.admin_apply_privacy_rectification(
  target_request_id uuid,
  new_first_name text,
  new_last_name text,
  new_birth_year integer,
  action_note text default null
)
returns jsonb
language plpgsql
security definer
set search_path = public, auth
as $$
declare
  target_request public.privacy_requests%rowtype;
  old_profile jsonb;
  next_steps jsonb;
begin
  if not public.is_velior_admin() then raise exception 'Accesso non autorizzato'; end if;
  if nullif(trim(new_first_name), '') is null or nullif(trim(new_last_name), '') is null then raise exception 'Nome e cognome sono obbligatori'; end if;
  if new_birth_year is not null and (new_birth_year < 1900 or new_birth_year > extract(year from current_date)::integer) then raise exception 'Anno di nascita non valido'; end if;

  select * into target_request from public.privacy_requests where id = target_request_id for update;
  if not found then raise exception 'Richiesta privacy non trovata'; end if;
  if target_request.request_type <> 'rectification' then raise exception 'La richiesta non è di rettifica'; end if;

  select to_jsonb(p) into old_profile from public.profiles p where p.user_id = target_request.user_id;

  insert into public.profiles(user_id, first_name, last_name, birth_year)
  values (target_request.user_id, trim(new_first_name), trim(new_last_name), new_birth_year)
  on conflict (user_id) do update set
    first_name = excluded.first_name,
    last_name = excluded.last_name,
    birth_year = excluded.birth_year,
    updated_at = now();

  update auth.users set raw_user_meta_data = coalesce(raw_user_meta_data, '{}'::jsonb) || jsonb_build_object(
    'first_name', trim(new_first_name),
    'last_name', trim(new_last_name),
    'birth_year', new_birth_year
  ) where id = target_request.user_id;

  next_steps := coalesce(target_request.workflow_steps, '{}'::jsonb) || jsonb_build_object(
    'identity_verified', true,
    'request_details_verified', true,
    'data_updated', true
  );

  update public.privacy_requests set
    status = 'processing',
    admin_note = coalesce(nullif(trim(action_note), ''), admin_note),
    workflow_steps = next_steps
  where id = target_request.id;

  insert into public.privacy_action_log(request_id, user_id, admin_user_id, action_type, action_details)
  values (target_request.id, target_request.user_id, auth.uid(), 'rectification_applied', jsonb_build_object(
    'before', old_profile,
    'after', jsonb_build_object('first_name', trim(new_first_name), 'last_name', trim(new_last_name), 'birth_year', new_birth_year)
  ));

  return jsonb_build_object('ok', true);
end;
$$;

revoke all on function public.admin_apply_privacy_rectification(uuid,text,text,integer,text) from public;
grant execute on function public.admin_apply_privacy_rectification(uuid,text,text,integer,text) to authenticated;

create or replace function public.admin_apply_privacy_restriction(
  target_request_id uuid,
  restriction_note text,
  action_note text default null
)
returns jsonb
language plpgsql
security definer
set search_path = public, auth
as $$
declare
  target_request public.privacy_requests%rowtype;
  next_steps jsonb;
begin
  if not public.is_velior_admin() then raise exception 'Accesso non autorizzato'; end if;
  if nullif(trim(restriction_note), '') is null then raise exception 'Indica l’ambito della limitazione'; end if;

  select * into target_request from public.privacy_requests where id = target_request_id for update;
  if not found then raise exception 'Richiesta privacy non trovata'; end if;
  if target_request.request_type <> 'restriction' then raise exception 'La richiesta non è di limitazione'; end if;

  update public.profiles set
    processing_restricted_at = now(),
    processing_restriction_reason = trim(restriction_note),
    updated_at = now()
  where user_id = target_request.user_id;

  insert into public.privacy_consents(user_id, consent_type, granted, policy_version, source)
  values (target_request.user_id, 'marketing', false, 'restriction-request', 'admin_gdpr_restriction');

  next_steps := coalesce(target_request.workflow_steps, '{}'::jsonb) || jsonb_build_object(
    'identity_verified', true,
    'scope_verified', true,
    'processing_restricted', true
  );

  update public.privacy_requests set
    status = 'processing',
    admin_note = coalesce(nullif(trim(action_note), ''), admin_note),
    workflow_steps = next_steps
  where id = target_request.id;

  insert into public.privacy_action_log(request_id, user_id, admin_user_id, action_type, action_details)
  values (target_request.id, target_request.user_id, auth.uid(), 'processing_restricted', jsonb_build_object('reason', trim(restriction_note)));

  return jsonb_build_object('ok', true);
end;
$$;

revoke all on function public.admin_apply_privacy_restriction(uuid,text,text) from public;
grant execute on function public.admin_apply_privacy_restriction(uuid,text,text) to authenticated;
