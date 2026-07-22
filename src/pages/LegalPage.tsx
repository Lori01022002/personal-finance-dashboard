type LegalPageProps = { page: 'privacy' | 'terms' | 'cookies' | 'licenses' | 'support' | 'account-delete' }

type LegalSection = readonly [title: string, body: string]
type LegalContent = { title: string; intro: string; updated?: string; sections: readonly LegalSection[] }

const content: Record<LegalPageProps['page'], LegalContent> = {
  privacy: {
    title: 'Informativa sulla Privacy',
    updated: 'Ultimo aggiornamento: 22 luglio 2026',
    intro: 'Documento predisposto per la fase di test di Velior. Prima della pubblicazione commerciale dovranno essere completati i dati identificativi e di contatto del titolare del trattamento.',
    sections: [
      ['Titolare del trattamento', 'Il titolare del trattamento sarà indicato con i dati legali definitivi prima della pubblicazione del servizio. Per la fase di test è disponibile l’indirizzo provvisorio privacy@velior.app.'],
      ['Dati trattati', 'Velior tratta i dati necessari alla registrazione e alla gestione dell’account, come email, nome, cognome e anno di nascita. Tratta inoltre i dati finanziari inseriti o importati volontariamente dall’utente, inclusi conti, movimenti, categorie, budget, obiettivi e preferenze dell’app.'],
      ['Finalità del trattamento', 'I dati sono utilizzati per creare e proteggere l’account, erogare le funzionalità richieste, sincronizzare le informazioni tra dispositivi, mostrare analisi finanziarie personali, gestire richieste di assistenza e prevenire accessi non autorizzati.'],
      ['Base del trattamento', 'I trattamenti necessari all’account e all’erogazione del servizio sono svolti per eseguire il rapporto con l’utente. Le comunicazioni promozionali o informative facoltative vengono inviate solo quando l’utente presta uno specifico consenso, separato dall’accettazione dei Termini.'],
      ['Elaborazione degli estratti conto', 'I documenti finanziari caricati dall’utente, inclusi PDF, CSV, fotografie e screenshot, vengono elaborati esclusivamente per identificare i movimenti bancari necessari all’importazione. Il documento originale non viene conservato né archiviato sui server di Velior. Dopo la conferma vengono salvati esclusivamente i dati dei movimenti selezionati, come data, descrizione, importo, categoria e conto associato.'],
      ['Autenticazione e sicurezza', 'L’autenticazione e la gestione della sessione sono fornite tramite Supabase. Velior può elaborare informazioni tecniche relative agli accessi, come data, dispositivo, indirizzo IP e posizione approssimativa, per inviare avvisi di sicurezza e proteggere l’account.'],
      ['Fornitori e destinatari', 'Velior utilizza fornitori tecnici necessari all’erogazione del servizio, tra cui Supabase per autenticazione e database, Vercel per l’hosting e, quando configurato, Resend per l’invio delle email di sicurezza. Questi soggetti trattano i dati secondo i rispettivi ruoli e condizioni contrattuali.'],
      ['Conservazione', 'I dati dell’account e i dati finanziari restano conservati finché l’account è attivo o per il periodo necessario a fornire il servizio. Le informazioni possono essere conservate più a lungo quando richiesto da obblighi di legge, sicurezza o gestione di contestazioni.'],
      ['Diritti dell’utente', 'L’utente può chiedere accesso, rettifica, cancellazione, limitazione, portabilità e opposizione nei casi previsti dal GDPR. Può inoltre revocare i consensi facoltativi senza compromettere la liceità del trattamento precedente. È possibile presentare reclamo al Garante per la protezione dei dati personali.'],
      ['Cancellazione dell’account', 'La cancellazione può essere avviata direttamente dall’app. L’operazione elimina l’account e i dati collegati secondo la procedura descritta nella pagina Cancellazione dell’account.'],
      ['Contatti', 'Contatto privacy provvisorio: privacy@velior.app. Prima della pubblicazione dovranno essere inseriti indirizzo, identità e ulteriori recapiti definitivi del titolare.']
    ]
  },
  terms: {
    title: 'Termini di Servizio',
    updated: 'Ultimo aggiornamento: 22 luglio 2026',
    intro: 'Termini predisposti per la fase di test. Prima della pubblicazione commerciale dovranno essere verificati e completati con i dati legali definitivi del fornitore del servizio.',
    sections: [
      ['Oggetto del servizio', 'Velior è uno strumento digitale per l’organizzazione finanziaria personale. Consente di registrare, importare, classificare e analizzare dati inseriti volontariamente dall’utente.'],
      ['Requisiti e registrazione', 'Per utilizzare le funzioni riservate è necessario creare un account, fornire informazioni corrette e accettare i presenti Termini e l’Informativa sulla Privacy. L’utente è responsabile della sicurezza delle proprie credenziali e delle attività svolte tramite il proprio account.'],
      ['Uso consentito', 'Il servizio deve essere utilizzato in modo lecito, personale e conforme alle presenti condizioni. Non è consentito tentare accessi non autorizzati, compromettere l’infrastruttura, aggirare misure di sicurezza o utilizzare Velior per attività fraudolente.'],
      ['Dati inseriti dall’utente', 'L’utente conserva la responsabilità dei dati caricati o registrati e deve verificare l’accuratezza dei risultati dell’importazione. Velior può proporre categorie, calcoli e riepiloghi automatici che devono essere controllati prima di assumere decisioni.'],
      ['Nessuna consulenza finanziaria', 'Informazioni, grafici, previsioni e calcoli hanno finalità informative e organizzative. Non costituiscono consulenza finanziaria, fiscale, legale, bancaria o di investimento e non sostituiscono il parere di un professionista qualificato.'],
      ['Disponibilità e modifiche', 'Velior può essere aggiornato, modificato, limitato o temporaneamente sospeso per manutenzione, sicurezza o evoluzione del prodotto. Non viene garantita l’assenza assoluta di interruzioni o errori.'],
      ['Limitazione di responsabilità', 'Nei limiti consentiti dalla legge, Velior non risponde di decisioni prese esclusivamente sulla base dei dati mostrati, di errori presenti nei documenti caricati, di classificazioni automatiche non verificate o di indisponibilità dipendenti da servizi di terzi. Restano ferme le responsabilità che non possono essere escluse per legge.'],
      ['Proprietà intellettuale', 'Il software, il marchio, l’interfaccia e i contenuti originali di Velior sono protetti dalle norme applicabili. Le librerie open source restano soggette alle rispettive licenze, consultabili nella pagina Licenze Open Source.'],
      ['Sospensione e chiusura', 'Velior può sospendere un account in caso di violazione delle condizioni, rischi di sicurezza o uso illecito. L’utente può eliminare il proprio account in qualsiasi momento dalle impostazioni.'],
      ['Modifiche ai Termini', 'Le condizioni possono essere aggiornate. In caso di modifiche rilevanti sarà indicata una nuova versione e, quando necessario, verrà richiesta una nuova accettazione.'],
      ['Legge e contatti', 'La disciplina applicabile e il foro competente dovranno essere definiti prima della pubblicazione commerciale. Contatto provvisorio: support@velior.app.']
    ]
  },
  cookies: {
    title: 'Cookie Policy',
    updated: 'Ultimo aggiornamento: 22 luglio 2026',
    intro: 'Velior utilizza esclusivamente cookie o tecnologie equivalenti necessari al funzionamento dell’applicazione. Al momento non utilizza strumenti pubblicitari, di remarketing o profilazione.',
    sections: [
      ['Cosa sono cookie e tecnologie equivalenti', 'Sono piccoli dati salvati dal browser o dal dispositivo per mantenere una sessione, ricordare una scelta o consentire il corretto funzionamento di un servizio digitale. Velior può utilizzare anche localStorage o meccanismi tecnici equivalenti.'],
      ['Tecnologie strettamente necessarie', 'Sono utilizzate per gestire l’autenticazione, mantenere l’utente connesso, proteggere la sessione, ricordare preferenze dell’interfaccia e memorizzare la presa visione di questa informativa. Senza queste tecnologie alcune funzioni non potrebbero operare correttamente.'],
      ['Nessuna profilazione pubblicitaria', 'Nella configurazione attuale Velior non utilizza cookie pubblicitari, pixel di marketing, sistemi di remarketing o tecnologie destinate a creare profili commerciali dell’utente.'],
      ['Banner informativo', 'Poiché vengono utilizzate esclusivamente tecnologie necessarie, il banner presente nell’app ha finalità informativa e non attiva strumenti facoltativi. Il pulsante Continua memorizza soltanto che l’informativa è stata mostrata.'],
      ['Gestione dal browser', 'L’utente può eliminare i dati del sito dalle impostazioni del browser. Questa operazione può disconnettere l’account, cancellare preferenze locali o far ricomparire il banner informativo.'],
      ['Modifiche future', 'Prima di introdurre analytics non essenziali, pubblicità o profilazione, Velior aggiornerà questa policy e implementerà, ove richiesto, un sistema di consenso preventivo e granulare.']
    ]
  },
  licenses: {
    title: 'Licenze Open Source',
    intro: 'Velior utilizza componenti software open source distribuiti secondo le rispettive licenze. I diritti sui singoli progetti restano dei relativi autori e contributori.',
    sections: [
      ['Componenti principali', 'Tra i principali componenti utilizzati figurano React, React DOM, Vite, TypeScript, Tailwind CSS, Supabase JS, Lucide React, PDF.js, Tesseract.js, jsPDF e jsPDF-AutoTable.'],
      ['Licenze applicabili', 'Ogni componente è regolato dalla licenza pubblicata nel relativo pacchetto o repository. L’elenco esatto delle dipendenze e delle versioni è contenuto nei file package.json e package-lock.json distribuiti con il progetto.'],
      ['Marchi', 'I nomi dei progetti e dei rispettivi titolari sono citati esclusivamente per attribuzione e non implicano sponsorizzazione o approvazione di Velior.'],
      ['Richieste', 'Per richieste relative alle attribuzioni open source è possibile contattare provvisoriamente support@velior.app.']
    ]
  },
  support: {
    title: 'Supporto Velior',
    intro: 'Per problemi di accesso, cancellazione dell’account o malfunzionamenti puoi contattare il supporto.',
    sections: [
      ['Email', 'support@velior.app'],
      ['Tempi di risposta', 'Durante la fase di test le richieste vengono gestite appena possibile.'],
      ['Cancellazione account', 'Puoi avviare la cancellazione da Profilo e sicurezza → Elimina account.'],
      ['Versione', 'Velior 2.10.14 – Compliance & Trust']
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
}

export function LegalPage({ page }: LegalPageProps) {
  const item = content[page]
  return <main className="min-h-screen bg-[#f4f7fb] px-5 py-10 text-slate-950">
    <div className="mx-auto max-w-3xl">
      <a href="/" className="text-sm font-semibold text-blue-700 hover:text-blue-600">← Torna al sito Velior</a>
      <div className="mt-6 rounded-[30px] border border-slate-200 bg-white p-6 shadow-xl shadow-slate-900/5 sm:p-9">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-blue-600">Velior</p>
        <h1 className="mt-3 text-3xl font-semibold tracking-[-0.04em] sm:text-4xl">{item.title}</h1>
        {item.updated && <p className="mt-3 text-xs font-medium text-slate-400">{item.updated}</p>}
        <p className="mt-4 leading-7 text-slate-600">{item.intro}</p>
        <div className="mt-8 space-y-7">{item.sections.map(([title, body]) => <section key={title}><h2 className="text-lg font-semibold text-slate-950">{title}</h2><p className="mt-2 leading-7 text-slate-600">{body}</p></section>)}</div>
        <div className="mt-9 flex flex-wrap gap-x-5 gap-y-2 border-t border-slate-200 pt-6 text-sm font-medium text-slate-500">
          <a href="/privacy" className="hover:text-blue-700">Privacy</a><a href="/terms" className="hover:text-blue-700">Termini</a><a href="/cookies" className="hover:text-blue-700">Cookie</a><a href="/licenses" className="hover:text-blue-700">Licenze</a><a href="/support" className="hover:text-blue-700">Supporto</a>
        </div>
      </div>
    </div>
  </main>
}
