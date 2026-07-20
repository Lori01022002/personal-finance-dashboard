# Finance OS v0.2.0

Versione con schema database definitivo per i moduli base:

- account Supabase Auth
- conti finanziari
- categorie
- transazioni
- Row Level Security per utente
- campi data coerenti (`transaction_date`)

## Installazione database

Eseguire `supabase/schema.sql` nel SQL Editor del progetto Supabase.

> La migration ricrea le tabelle finanziarie e cancella eventuali dati di prova, ma non elimina gli utenti Auth.

## Variabili Vercel

- `VITE_SUPABASE_URL`
- `VITE_SUPABASE_PUBLISHABLE_KEY`
