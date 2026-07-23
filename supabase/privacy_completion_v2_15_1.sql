-- Velior v2.15.1 — Completamento operativo richieste GDPR
-- Eseguire dopo privacy_export_v2_14_3.sql.

alter table public.privacy_requests
  add column if not exists request_details jsonb not null default '{}'::jsonb,
  add column if not exists resolution_details jsonb not null default '{}'::jsonb;

alter table public.profiles
  add column if not exists processing_restricted boolean not null default false,
  add column if not exists restriction_applied_at timestamptz,
  add column if not exists restriction_reason text;

create table if not exists public.privacy_request_events (
  id uuid primary key default gen_random_uuid(),
  request_id uuid not null references public.privacy_requests(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  admin_user_id uuid references auth.users(id) on delete set null,
  event_type text not null,
  event_details jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists privacy_request_events_request_idx
  on public.privacy_request_events(request_id, created_at desc);

alter table public.privacy_request_events enable row level security;

drop policy if exists "Admins read privacy request events" on public.privacy_request_events;
create policy "Admins read privacy request events" on public.privacy_request_events
for select using (public.is_velior_admin());

-- La stessa esportazione viene usata per portabilità e diritto di accesso.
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

  select * into target_request from public.privacy_requests where id = target_request_id;
  if not found then raise exception 'Richiesta privacy non trovata'; end if;
  if target_request.request_type not in ('portability', 'access') then
    raise exception 'Il pacchetto dati è disponibile solo per accesso o portabilità';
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
    'recurring_transactions', coalesce((select jsonb_agg(to_jsonb(r) - 'user_id' order by r.created_at) from public.recurring_transactions r where r.user_id = target_request.user_id), '[]'::jsonb),
    'categorization_rules', coalesce((select jsonb_agg(to_jsonb(cr) - 'user_id' order by cr.created_at) from public.categorization_rules cr where cr.user_id = target_request.user_id), '[]'::jsonb),
    'privacy_consents', coalesce((select jsonb_agg(to_jsonb(pc) - 'user_id' order by pc.created_at) from public.privacy_consents pc where pc.user_id = target_request.user_id), '[]'::jsonb),
    'privacy_requests', coalesce((select jsonb_agg((to_jsonb(pr) - 'user_id' - 'admin_note' - 'workflow_steps') order by pr.created_at) from public.privacy_requests pr where pr.user_id = target_request.user_id), '[]'::jsonb)
  );

  return result;
end;
$$;

revoke all on function public.admin_generate_gdpr_export(uuid) from public;
grant execute on function public.admin_generate_gdpr_export(uuid) to authenticated;

-- Ricrea il riepilogo amministrativo includendo dettagli e stato limitazione.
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
  request_details jsonb,
  resolution_details jsonb,
  processing_restricted boolean,
  restriction_applied_at timestamptz
)
language plpgsql
security definer
set search_path = public, auth
as $$
begin
  if not public.is_velior_admin() then raise exception 'Accesso non autorizzato'; end if;
  return query
  select
    r.id, r.user_id, u.email::text,
    coalesce(nullif(u.raw_user_meta_data ->> 'first_name', ''), p.first_name)::text,
    coalesce(nullif(u.raw_user_meta_data ->> 'last_name', ''), p.last_name)::text,
    p.birth_year,
    r.request_type, r.status, r.admin_note, r.created_at, r.updated_at, r.completed_at,
    r.workflow_steps, r.archive_generated_at, r.delivery_sent_at,
    r.request_details, r.resolution_details,
    coalesce(p.processing_restricted, false), p.restriction_applied_at
  from public.privacy_requests r
  join auth.users u on u.id = r.user_id
  left join public.profiles p on p.user_id = r.user_id
  order by r.created_at desc
  limit greatest(1, least(coalesce(result_limit, 500), 1000));
end;
$$;

revoke all on function public.admin_get_privacy_requests(integer) from public;
grant execute on function public.admin_get_privacy_requests(integer) to authenticated;

create or replace function public.admin_complete_gdpr_request(
  target_request_id uuid,
  action_payload jsonb default '{}'::jsonb
)
returns jsonb
language plpgsql
security definer
set search_path = public, auth
as $$
declare
  target_request public.privacy_requests%rowtype;
  target_profile public.profiles%rowtype;
  now_value timestamptz := now();
  next_steps jsonb;
  next_resolution jsonb := coalesce(action_payload, '{}'::jsonb);
  new_first_name text;
  new_last_name text;
  new_birth_year integer;
  restriction_text text;
begin
  if not public.is_velior_admin() then raise exception 'Accesso non autorizzato'; end if;

  select * into target_request from public.privacy_requests where id = target_request_id for update;
  if not found then raise exception 'Richiesta privacy non trovata'; end if;
  if target_request.status = 'completed' then raise exception 'La richiesta è già completata'; end if;
  if target_request.request_type not in ('access', 'rectification', 'restriction') then
    raise exception 'Tipo di richiesta non gestito da questa funzione';
  end if;

  next_steps := coalesce(target_request.workflow_steps, '{}'::jsonb);

  if target_request.request_type = 'access' then
    next_steps := next_steps || jsonb_build_object(
      'identity_verified', true,
      'data_collected', true,
      'response_prepared', true,
      'response_sent', true
    );
    next_resolution := jsonb_build_object('archive_generated_at', now_value, 'delivery_mode', 'manual_download');

  elsif target_request.request_type = 'rectification' then
    select * into target_profile from public.profiles where user_id = target_request.user_id for update;
    if not found then raise exception 'Profilo utente non trovato'; end if;

    new_first_name := trim(coalesce(action_payload ->> 'first_name', target_profile.first_name));
    new_last_name := trim(coalesce(action_payload ->> 'last_name', target_profile.last_name));
    if action_payload ? 'birth_year' and action_payload ->> 'birth_year' is not null and action_payload ->> 'birth_year' <> '' then
      new_birth_year := (action_payload ->> 'birth_year')::integer;
      if new_birth_year < 1900 or new_birth_year > extract(year from current_date)::integer then
        raise exception 'Anno di nascita non valido';
      end if;
    else
      new_birth_year := target_profile.birth_year;
    end if;

    update public.profiles set
      first_name = new_first_name,
      last_name = new_last_name,
      birth_year = new_birth_year,
      updated_at = now_value
    where user_id = target_request.user_id;

    update auth.users set raw_user_meta_data = coalesce(raw_user_meta_data, '{}'::jsonb) || jsonb_build_object(
      'first_name', new_first_name,
      'last_name', new_last_name,
      'birth_year', new_birth_year
    ) where id = target_request.user_id;

    next_steps := next_steps || jsonb_build_object(
      'identity_verified', true,
      'request_details_verified', true,
      'data_updated', true,
      'confirmation_sent', true
    );
    next_resolution := jsonb_build_object('first_name', new_first_name, 'last_name', new_last_name, 'birth_year', new_birth_year);

  elsif target_request.request_type = 'restriction' then
    restriction_text := nullif(trim(coalesce(action_payload ->> 'reason', target_request.request_details ->> 'reason', '')), '');
    update public.profiles set
      processing_restricted = true,
      restriction_applied_at = now_value,
      restriction_reason = restriction_text,
      updated_at = now_value
    where user_id = target_request.user_id;

    update auth.users set raw_user_meta_data = coalesce(raw_user_meta_data, '{}'::jsonb) || jsonb_build_object(
      'marketing_consent', false,
      'processing_restricted', true,
      'restriction_applied_at', now_value
    ) where id = target_request.user_id;

    insert into public.privacy_consents(user_id, consent_type, granted, policy_version, source)
    values (target_request.user_id, 'marketing', false, 'restriction-request', 'admin_gdpr_workflow');

    next_steps := next_steps || jsonb_build_object(
      'identity_verified', true,
      'scope_verified', true,
      'processing_restricted', true,
      'confirmation_sent', true
    );
    next_resolution := jsonb_build_object('processing_restricted', true, 'restriction_applied_at', now_value, 'reason', restriction_text);
  end if;

  update public.privacy_requests set
    status = 'completed',
    workflow_steps = next_steps,
    resolution_details = next_resolution,
    archive_generated_at = case when target_request.request_type = 'access' then now_value else archive_generated_at end,
    delivery_sent_at = case when target_request.request_type = 'access' then now_value else delivery_sent_at end,
    completed_at = now_value
  where id = target_request_id;

  insert into public.privacy_request_events(request_id, user_id, admin_user_id, event_type, event_details)
  values (target_request_id, target_request.user_id, auth.uid(), 'request_completed', jsonb_build_object(
    'request_type', target_request.request_type,
    'resolution', next_resolution
  ));

  return jsonb_build_object('ok', true, 'request_id', target_request_id, 'request_type', target_request.request_type, 'completed_at', now_value);
end;
$$;

revoke all on function public.admin_complete_gdpr_request(uuid, jsonb) from public;
grant execute on function public.admin_complete_gdpr_request(uuid, jsonb) to authenticated;
