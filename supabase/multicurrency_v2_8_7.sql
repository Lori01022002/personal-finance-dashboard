-- Velior v2.8.7 - supporto multivaluta
begin;
alter table public.transactions add column if not exists currency text;
update public.transactions t set currency = coalesce(t.currency, a.currency, 'EUR') from public.accounts a where a.id = t.account_id;
alter table public.transactions alter column currency set default 'EUR';
alter table public.transactions alter column currency set not null;
do $$ begin
  if not exists (select 1 from pg_constraint where conname = 'transactions_currency_length') then
    alter table public.transactions add constraint transactions_currency_length check (char_length(currency) = 3);
  end if;
end $$;
alter table public.recurring_transactions add column if not exists currency text;
update public.recurring_transactions r set currency = coalesce(r.currency, a.currency, 'EUR') from public.accounts a where a.id = r.account_id;
alter table public.recurring_transactions alter column currency set default 'EUR';
alter table public.recurring_transactions alter column currency set not null;
commit;
