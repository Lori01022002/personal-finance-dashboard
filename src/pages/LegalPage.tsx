type LegalPageProps = { page: 'privacy' | 'terms' | 'support' | 'account-delete' }

const content = {
  privacy: {
    title: 'Informativa sulla privacy',
    intro: 'Versione provvisoria per la fase di test di Velior. Prima della pubblicazione dovranno essere inseriti i dati definitivi del titolare e i contatti ufficiali.',
    sections: [
      ['Dati trattati', 'Velior tratta i dati necessari alla creazione dell’account, tra cui email, nome, cognome e anno di nascita, oltre ai dati finanziari inseriti volontariamente dall’utente.'],
      ['Finalità', 'I dati sono utilizzati per fornire il servizio, sincronizzare le informazioni tra dispositivi, migliorare la sicurezza e consentire la gestione dell’account.'],
      ['Conservazione e cancellazione', 'I dati restano conservati finché l’account è attivo. L’utente può richiedere la cancellazione completa direttamente dall’app.'],
      ['Elaborazione degli estratti conto', 'I documenti finanziari caricati dall’utente, inclusi PDF, CSV, fotografie e screenshot, vengono elaborati esclusivamente per identificare i movimenti bancari necessari all’importazione. Il documento originale non viene conservato né archiviato sui server di Velior. Dopo la conferma dell’importazione vengono salvati esclusivamente i dati dei movimenti selezionati dall’utente, quali data, descrizione, importo, categoria e conto associato, necessari al corretto funzionamento dell’applicazione. Velior non utilizza gli estratti conto caricati per finalità diverse dall’importazione dei movimenti finanziari.'],
      ['Fornitori', 'L’infrastruttura utilizza Supabase per autenticazione e database e Vercel per l’hosting dell’applicazione.'],
      ['Contatti', 'Email privacy provvisoria: privacy@velior.app']
    ]
  },
  terms: {
    title: 'Termini di utilizzo',
    intro: 'Versione provvisoria per la fase di test di Velior.',
    sections: [
      ['Uso del servizio', 'Velior è uno strumento di organizzazione finanziaria personale. L’utente è responsabile dell’accuratezza dei dati inseriti e della sicurezza delle proprie credenziali.'],
      ['Nessuna consulenza finanziaria', 'Le informazioni, i grafici e i calcoli mostrati da Velior hanno finalità esclusivamente informative e non costituiscono consulenza finanziaria, fiscale, legale o bancaria.'],
      ['Disponibilità', 'Il servizio può essere aggiornato, modificato o temporaneamente sospeso per manutenzione o motivi di sicurezza.'],
      ['Account', 'L’utente può eliminare il proprio account in qualunque momento dalle impostazioni del profilo.'],
      ['Contatti', 'Email di supporto provvisoria: support@velior.app']
    ]
  },
  support: {
    title: 'Supporto Velior',
    intro: 'Per problemi di accesso, cancellazione account o malfunzionamenti puoi contattare il supporto.',
    sections: [
      ['Email', 'support@velior.app'],
      ['Tempi di risposta', 'Durante la fase di test le richieste vengono gestite appena possibile.'],
      ['Cancellazione account', 'Puoi avviare la cancellazione da Profilo e sicurezza → Elimina account.'],
      ['Versione', 'Velior 2.10.0 – Presenza pubblica']
    ]
  },
  'account-delete': {
    title: 'Cancellazione dell’account',
    intro: 'Velior permette di avviare la cancellazione definitiva dell’account direttamente dall’applicazione.',
    sections: [
      ['Come eliminare l’account', 'Accedi a Velior, apri Impostazioni, entra in Profilo e sicurezza e seleziona Elimina definitivamente l’account. Segui quindi la procedura di conferma.'],
      ['Dati eliminati', 'La procedura elimina l’account e i dati collegati, inclusi conti, movimenti, categorie e altre informazioni associate al profilo.'],
      ['Operazione definitiva', 'Dopo la conferma la cancellazione non può essere annullata e i dati non possono essere recuperati.'],
      ['Problemi di accesso', 'Se non riesci ad accedere al tuo account, contatta il supporto provvisorio all’indirizzo support@velior.app.']
    ]
  }
} as const

export function LegalPage({ page }: LegalPageProps) {
  const item = content[page]
  return <main className="min-h-screen bg-[#f4f7fb] px-5 py-10 text-slate-950">
    <div className="mx-auto max-w-3xl">
      <a href="/" className="text-sm font-semibold text-blue-700 hover:text-blue-600">← Torna al sito Velior</a>
      <div className="mt-6 rounded-[30px] border border-slate-200 bg-white p-6 shadow-xl shadow-slate-900/5 sm:p-9">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-blue-600">Velior</p>
        <h1 className="mt-3 text-3xl font-semibold tracking-[-0.04em] sm:text-4xl">{item.title}</h1>
        <p className="mt-4 leading-7 text-slate-600">{item.intro}</p>
        <div className="mt-8 space-y-7">{item.sections.map(([title, body]) => <section key={title}><h2 className="text-lg font-semibold text-slate-950">{title}</h2><p className="mt-2 leading-7 text-slate-600">{body}</p></section>)}</div>
      </div>
    </div>
  </main>
}
