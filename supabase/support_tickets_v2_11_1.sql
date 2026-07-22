-- VELIOR v2.11.1 - SISTEMA TICKET E ASSISTENZA
-- Esegui questo file nel SQL Editor di Supabase DOPO lo script admin v2.11.0.

create sequence if not exists public.support_ticket_number_seq start 1001;

create table if not exists public.support_tickets (
  id uuid primary key default gen_random_uuid(),
  ticket_number bigint not null unique default nextval('public.support_ticket_number_seq'),
  user_id uuid not null references auth.users(id) on delete cascade,
  user_email text not null,
  kind text not null check (kind in ('support','bug','feedback')),
  subject text not null check (char_length(subject) between 3 and 160),
  message text not null check (char_length(message) between 3 and 10000),
  status text not null default 'open' check (status in ('open','in_progress','resolved','closed')),
  priority text not null default 'medium' check (priority in ('low','medium','high')),
  attachment_path text,
  technical_info jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  resolved_at timestamptz
);

create table if not exists public.support_ticket_history (
  id bigint generated always as identity primary key,
  ticket_id uuid not null references public.support_tickets(id) on delete cascade,
  changed_by uuid references auth.users(id) on delete set null,
  old_status text,
  new_status text not null,
  created_at timestamptz not null default now()
);

create index if not exists support_tickets_user_id_idx on public.support_tickets(user_id);
create index if not exists support_tickets_status_idx on public.support_tickets(status, created_at desc);
create index if not exists support_tickets_kind_idx on public.support_tickets(kind, created_at desc);

alter table public.support_tickets enable row level security;
alter table public.support_ticket_history enable row level security;

drop policy if exists "Users create own tickets" on public.support_tickets;
create policy "Users create own tickets" on public.support_tickets for insert to authenticated
with check (user_id = auth.uid() and lower(user_email) = lower(coalesce(auth.jwt()->>'email','')));

drop policy if exists "Users read own tickets" on public.support_tickets;
create policy "Users read own tickets" on public.support_tickets for select to authenticated
using (user_id = auth.uid() or public.is_velior_admin());

drop policy if exists "Admins update tickets" on public.support_tickets;
create policy "Admins update tickets" on public.support_tickets for update to authenticated
using (public.is_velior_admin()) with check (public.is_velior_admin());

drop policy if exists "Admins read history" on public.support_ticket_history;
create policy "Admins read history" on public.support_ticket_history for select to authenticated
using (public.is_velior_admin());

create or replace function public.touch_support_ticket()
returns trigger language plpgsql security definer set search_path=public as $$
begin
  new.updated_at=now();
  if old.status is distinct from new.status then
    insert into public.support_ticket_history(ticket_id,changed_by,old_status,new_status)
    values(new.id,auth.uid(),old.status,new.status);
  end if;
  return new;
end;$$;

drop trigger if exists support_ticket_touch_trigger on public.support_tickets;
create trigger support_ticket_touch_trigger before update on public.support_tickets
for each row execute function public.touch_support_ticket();

-- Bucket privato per screenshot dei bug.
insert into storage.buckets (id,name,public,file_size_limit,allowed_mime_types)
values ('ticket-attachments','ticket-attachments',false,5242880,array['image/png','image/jpeg','image/webp'])
on conflict (id) do update set public=false,file_size_limit=5242880,allowed_mime_types=array['image/png','image/jpeg','image/webp'];

drop policy if exists "Users upload ticket screenshots" on storage.objects;
create policy "Users upload ticket screenshots" on storage.objects for insert to authenticated
with check (bucket_id='ticket-attachments' and (storage.foldername(name))[1]=auth.uid()::text);

drop policy if exists "Admins read ticket screenshots" on storage.objects;
create policy "Admins read ticket screenshots" on storage.objects for select to authenticated
using (bucket_id='ticket-attachments' and ((storage.foldername(name))[1]=auth.uid()::text or public.is_velior_admin()));

grant usage, select on sequence public.support_ticket_number_seq to authenticated;
grant select, insert on public.support_tickets to authenticated;
grant update on public.support_tickets to authenticated;
grant select on public.support_ticket_history to authenticated;
