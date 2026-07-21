type LegalPageProps = { page: 'privacy' | 'terms' | 'support' }

const content = {
  privacy: {
    title: 'Informativa sulla privacy',
    intro: 'Versione provvisoria per la fase di test di Velior. Prima della pubblicazione dovranno essere inseriti i dati definitivi del titolare e i contatti ufficiali.',
    sections: [
      ['Dati trattati', 'Velior tratta i dati necessari alla creazione dell’account, tra cui email, nome, cognome e anno di nascita, oltre ai dati finanziari inseriti volontariamente dall’utente.'],
      ['Finalità', 'I dati sono utilizzati per fornire il servizio, sincronizzare le informazioni tra dispositivi, migliorare la sicurezza e consentire la gestione dell’account.'],
      ['Conservazione e cancellazione', 'I dati restano conservati finché l’account è attivo. L’utente può richiedere la cancellazione completa direttamente dall’app.'],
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
      ['Versione', 'Velior 2.9.0 – Preparazione App Store']
    ]
  }
} as const

export function LegalPage({ page }: LegalPageProps) {
  const item = content[page]
  return <main className="min-h-screen bg-[#070b16] px-5 py-10 text-slate-100">
    <div className="mx-auto max-w-3xl">
      <a href="/" className="text-sm font-medium text-blue-300 hover:text-blue-200">← Torna a Velior</a>
      <div className="mt-6 rounded-[30px] border border-white/[0.08] bg-[#0d1322] p-6 shadow-2xl sm:p-9">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-blue-300/70">Velior</p>
        <h1 className="mt-3 text-3xl font-semibold tracking-[-0.04em]">{item.title}</h1>
        <p className="mt-4 leading-7 text-slate-400">{item.intro}</p>
        <div className="mt-8 space-y-7">{item.sections.map(([title, body]) => <section key={title}><h2 className="text-lg font-semibold text-white">{title}</h2><p className="mt-2 leading-7 text-slate-400">{body}</p></section>)}</div>
      </div>
    </div>
  </main>
}
