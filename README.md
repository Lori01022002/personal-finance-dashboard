# Personal Finance OS v1.0

Base reale React + TypeScript + Tailwind + Supabase, pronta per GitHub e Vercel.

## Configurazione

1. Esegui `supabase/schema.sql` nel SQL Editor di Supabase.
2. In Vercel aggiungi:
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_PUBLISHABLE_KEY`
3. Build command: `npm run build`
4. Output directory: `dist`

## Avvio locale

```bash
cp .env.example .env.local
npm install
npm run dev
```

Non caricare mai Secret key, service_role o password del database.
