# Finance OS v0.5.1 — Correzione “Senza categoria”

Versione dedicata alla nuova esperienza della Panoramica.

## Novità

- Nuovo hero con Patrimonio e andamento a 30 giorni
- Nuovo componente proprietario “Corsie” per le spese per categoria
- Riepilogo Entrate, Uscite, Risparmio e Conti
- Sezione “Le tue finanze” con osservazioni automatiche
- Timeline moderna degli ultimi movimenti
- Pagina Movimenti separata e funzionante
- Nuovi componenti riutilizzabili e animazioni discrete
- Interfaccia mobile migliorata
- Linguaggio UI in italiano

## Installazione

1. Copia tutti i file nella cartella locale del repository GitHub, sostituendo quelli esistenti.
2. Mantieni il tuo file `.env.local` con:
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_PUBLISHABLE_KEY`
3. In GitHub Desktop esegui Commit e Push.
4. Vercel pubblicherà la nuova versione automaticamente.

Non è richiesta alcuna migrazione SQL rispetto alla v0.4.


## Correzione v0.5.1

- Cliccando sulla corsia “Senza categoria” vengono mostrati solo i movimenti con `category_id` nullo.
- Aggiunta “Senza categoria” al filtro della pagina Movimenti.
- Nessuna modifica a Supabase, autenticazione, conti o saldi.


## v0.6.0
- Home personalizzabile
- Widget visibili/nascosti
- Riordino dei widget con controlli su/giù
- Preferenze salvate localmente per dispositivo
- Filtro Senza categoria mantenuto e verificato


## Novità v2.2.0
- Menu account ampliato con collegamenti a profilo, impostazioni, privacy e supporto.
- Cambio password spostato in una finestra dedicata.
- Avatar caricabile e rimovibile, salvato sul dispositivo.
- Informazioni account con ultimo accesso e ID utente copiabile.
- Area profilo rifinita e più compatta.
