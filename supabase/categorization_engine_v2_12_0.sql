begin;
create table if not exists public.categorization_rules (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  match_text text not null check (char_length(trim(match_text)) between 2 and 120),
  display_name text check (display_name is null or char_length(trim(display_name)) <= 120),
  category_id uuid not null references public.categories(id) on delete cascade,
  kind text not null check (kind in ('income','expense')),
  is_active boolean not null default true,
  priority integer not null default 100,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique(user_id, kind, match_text)
);
create index if not exists categorization_rules_user_idx on public.categorization_rules(user_id, is_active, priority desc);
alter table public.categorization_rules enable row level security;
drop policy if exists categorization_rules_select_own on public.categorization_rules;
drop policy if exists categorization_rules_insert_own on public.categorization_rules;
drop policy if exists categorization_rules_update_own on public.categorization_rules;
drop policy if exists categorization_rules_delete_own on public.categorization_rules;
create policy categorization_rules_select_own on public.categorization_rules for select using (auth.uid() = user_id);
create policy categorization_rules_insert_own on public.categorization_rules for insert with check (auth.uid() = user_id and exists (select 1 from public.categories c where c.id=category_id and c.user_id=auth.uid() and c.kind=kind));
create policy categorization_rules_update_own on public.categorization_rules for update using (auth.uid() = user_id) with check (auth.uid() = user_id and exists (select 1 from public.categories c where c.id=category_id and c.user_id=auth.uid() and c.kind=kind));
create policy categorization_rules_delete_own on public.categorization_rules for delete using (auth.uid() = user_id);
drop trigger if exists categorization_rules_set_updated_at on public.categorization_rules;
create trigger categorization_rules_set_updated_at before update on public.categorization_rules for each row execute function public.set_updated_at();
commit;
