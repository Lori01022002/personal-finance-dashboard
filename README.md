# Dashboard finanziaria v0.5

Versione PWA locale della dashboard personale.

## Novità della v0.5

- Nuovo design più vicino a un'app mobile, senza copiare direttamente iOS.
- “Corsie di spesa” al posto del grafico ad anello.
- Filtri per periodo, categoria e testo.
- Flusso entrate/uscite degli ultimi sei mesi.
- Insight automatici.
- Inserimento dei movimenti tramite pannello mobile.
- Budget mensili per categoria.
- Importazione ed esportazione CSV.
- Migrazione automatica dei dati salvati dalla prima versione.
- PWA installabile e utilizzabile offline.

## Pubblicazione su GitHub Pages

1. Crea un repository nuovo su GitHub.
2. Carica nella root tutti i file e le cartelle contenuti in questo pacchetto.
3. Apri `Settings > Pages`.
4. In `Build and deployment`, seleziona `Deploy from a branch`.
5. Seleziona il branch `main` e la cartella `/root`.
6. Salva e attendi che GitHub generi il link.

## Uso locale

Il file `index.html` si può aprire direttamente nel browser.  
Per installazione PWA e funzionamento offline è preferibile pubblicarlo su GitHub Pages oppure avviarlo tramite un piccolo server locale.

I dati sono memorizzati nel `localStorage` del browser: restano sul dispositivo e non vengono inviati a server esterni.
