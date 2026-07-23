-- Velior v2.14.3 — Generazione sicura del pacchetto dati GDPR
-- Eseguire dopo privacy_workflow_v2_14_2.sql.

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
  if target_request.request_type <> 'portability' then raise exception 'Lo ZIP è disponibile solo per richieste di portabilità'; end if;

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
