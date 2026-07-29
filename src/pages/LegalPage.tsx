import { APP_INFO, LEGAL_PLACEHOLDERS_PENDING } from '../config/appInfo'

type LegalPageName = 'privacy' | 'terms' | 'cookies' | 'licenses' | 'support' | 'account-delete' | 'gdpr' | 'security' | 'contacts' | 'about'
type LegalPageProps = { page: LegalPageName }
type LegalSection = { title: string; body: string }
type LegalContent = { title: string; eyebrow: string; intro: string; updated?: string; sections: LegalSection[] }

const providerSummary = 'Supabase per autenticazione e database; Vercel per hosting e distribuzione web; eventuali fornitori di posta transazionale soltanto quando configurati.'

const content: Record<LegalPageName, LegalContent> = {
  privacy: {
    title: 'Informativa sulla Privacy', eyebrow: 'Privacy e trasparenza', updated: `Ultimo aggiornamento: ${APP_INFO.legalLastUpdated}`,
    intro: 'Questa informativa descrive come Velior tratta i dati personali degli utenti, in conformità al Regolamento (UE) 2016/679 (GDPR) e alla normativa italiana applicabile.',
    sections: [
      { title: '1. Titolare del trattamento', body: `Titolare: ${APP_INFO.ownerName}. Sede: ${APP_INFO.ownerAddress}. Identificativo fiscale: ${APP_INFO.ownerTaxId}. Contatto privacy: ${APP_INFO.privacyEmail}.` },
      { title: '2. Dati trattati', body: 'Dati di registrazione e profilo, come indirizzo email, nome, cognome, anno di nascita e telefono facoltativo; dati tecnici e di sicurezza relativi a sessioni e accessi; dati finanziari inseriti volontariamente, inclusi conti, saldi, movimenti, categorie, ricorrenze, preferenze e richieste di assistenza o privacy.' },
      { title: '3. Finalità e basi giuridiche', body: 'I dati sono trattati per creare e proteggere l’account, erogare e sincronizzare il servizio, gestire assistenza e richieste dell’utente, prevenire abusi e adempiere a obblighi di legge. Le basi giuridiche sono l’esecuzione del contratto, l’adempimento di obblighi legali e il legittimo interesse alla sicurezza del servizio. Eventuali comunicazioni facoltative richiedono un consenso separato.' },
      { title: '4. Dati finanziari', body: 'Velior organizza informazioni fornite dall’utente e non accede autonomamente ai conti bancari. I dati mostrati devono essere verificati dall’utente e non costituiscono consulenza finanziaria, fiscale, legale o bancaria.' },
      { title: '5. Documenti ed estratti conto', body: 'Quando la funzione di importazione sarà disponibile, PDF, CSV, fotografie o screenshot saranno elaborati esclusivamente per estrarre i movimenti. Il documento originale non sarà conservato dopo l’elaborazione; saranno salvati soltanto i dati confermati dall’utente. Eventuali cambiamenti tecnici saranno descritti prima dell’attivazione della funzione.' },
      { title: '6. Fornitori e destinatari', body: `${providerSummary} I fornitori operano secondo i rispettivi ruoli privacy e accordi contrattuali. I dati non vengono venduti e non sono utilizzati per pubblicità comportamentale.` },
      { title: '7. Trasferimenti fuori dallo SEE', body: 'Qualora un fornitore tratti dati fuori dallo Spazio Economico Europeo, il trasferimento avverrà mediante una decisione di adeguatezza o garanzie riconosciute dal GDPR, incluse le clausole contrattuali standard, ove applicabili.' },
      { title: '8. Conservazione', body: 'I dati dell’account e i dati finanziari sono conservati finché l’account rimane attivo. Dopo la cancellazione vengono eliminati o anonimizzati, salvo periodi ulteriori necessari per obblighi di legge, sicurezza, prevenzione frodi o difesa di diritti. I ticket possono essere conservati per il tempo necessario a gestire la richiesta e documentarne l’esito.' },
      { title: '9. Sicurezza', body: 'Velior utilizza connessioni HTTPS, autenticazione, separazione logica dei dati degli utenti e controlli di accesso sul database. Nessun sistema è privo di rischi; l’utente deve proteggere le credenziali e segnalare tempestivamente attività sospette.' },
      { title: '10. Diritti dell’interessato', body: 'L’utente può chiedere accesso, rettifica, cancellazione, limitazione, portabilità e opposizione nei casi previsti, oltre a revocare eventuali consensi. Le richieste possono essere avviate dall’app o inviate al contatto privacy. È sempre possibile proporre reclamo al Garante per la protezione dei dati personali.' },
      { title: '11. Minori', body: 'Velior non è destinato a minori che non possano validamente accettare i Termini secondo la normativa applicabile. Non raccogliamo consapevolmente dati di minori in violazione della legge.' },
      { title: '12. Modifiche', body: 'Le modifiche sostanziali saranno comunicate nell’app o tramite i recapiti disponibili. La data di aggiornamento consente di identificare la versione applicabile.' },
    ]
  },
  terms: {
    title: 'Termini e Condizioni d’uso', eyebrow: 'Condizioni del servizio', updated: `Ultimo aggiornamento: ${APP_INFO.legalLastUpdated}`,
    intro: 'I presenti Termini regolano l’accesso e l’utilizzo di Velior. Creando un account, l’utente dichiara di averli letti e accettati insieme all’Informativa sulla Privacy.',
    sections: [
      { title: '1. Fornitore del servizio', body: `Velior è fornito da ${APP_INFO.ownerName}, con sede in ${APP_INFO.ownerAddress}. Contatto: ${APP_INFO.supportEmail}.` },
      { title: '2. Funzione di Velior', body: 'Velior è uno strumento di organizzazione delle finanze personali. Permette di inserire, classificare, consultare ed esportare dati finanziari personali. Non è una banca, un intermediario, un consulente finanziario o un servizio di pagamento.' },
      { title: '3. Registrazione e account', body: 'L’utente deve fornire dati corretti, mantenere riservate le credenziali e comunicare accessi non autorizzati. Ogni account è personale. L’utente è responsabile delle attività effettuate tramite il proprio account, salvo uso illecito non imputabile.' },
      { title: '4. Limiti del servizio', body: 'La versione disponibile può prevedere limiti tecnici o funzionali, incluso il numero massimo di conti creabili. Tali limiti possono essere modificati con gli aggiornamenti, purché nel rispetto dei diritti già maturati e della normativa applicabile.' },
      { title: '5. Uso corretto', body: 'È vietato usare Velior per attività illecite, tentare di aggirare misure di sicurezza, accedere a dati altrui, interferire con il servizio, caricare contenuti dannosi o violare diritti di terzi.' },
      { title: '6. Dati e verifiche dell’utente', body: 'L’utente mantiene la titolarità dei dati inseriti ed è responsabile della loro liceità e accuratezza. Calcoli, categorie e riepiloghi possono contenere errori e devono essere verificati prima di assumere decisioni.' },
      { title: '7. Nessuna consulenza', body: 'Velior non fornisce raccomandazioni personalizzate né consulenza finanziaria, fiscale, legale, bancaria o di investimento. Le informazioni hanno finalità esclusivamente organizzative e informative.' },
      { title: '8. Disponibilità e aggiornamenti', body: 'Il servizio può essere aggiornato, modificato o temporaneamente sospeso per manutenzione, sicurezza o evoluzione tecnica. Non è garantita l’assenza assoluta di errori o interruzioni, ma saranno adottate misure ragionevoli per garantire continuità e protezione dei dati.' },
      { title: '9. Responsabilità', body: 'Nei limiti consentiti dalla legge, il fornitore non risponde di perdite derivanti da dati inesatti inseriti dall’utente, decisioni assunte senza verifica, indisponibilità di terzi o uso contrario ai Termini. Restano impregiudicate le responsabilità non escludibili e i diritti inderogabili dei consumatori.' },
      { title: '10. Proprietà intellettuale', body: 'Marchio, interfaccia, codice originale, grafica e contenuti di Velior sono protetti. Le componenti open source restano disciplinate dalle rispettive licenze. Nessun diritto viene trasferito all’utente oltre alla licenza personale, limitata e revocabile necessaria per usare il servizio.' },
      { title: '11. Sospensione e cancellazione', body: 'L’account può essere sospeso in caso di violazioni, rischi di sicurezza o obblighi legali. L’utente può eliminare l’account dalle impostazioni. La cancellazione è definitiva, fatti salvi gli obblighi di conservazione previsti dalla legge.' },
      { title: '12. Modifiche dei Termini', body: 'Le modifiche rilevanti saranno comunicate con ragionevole anticipo quando necessario. Se richiesto dalla legge o dalla natura della modifica, sarà domandata una nuova accettazione.' },
      { title: '13. Legge applicabile e controversie', body: 'Si applica la legge italiana, fatti salvi i diritti inderogabili riconosciuti al consumatore dal Paese di residenza. Per i consumatori è competente il foro previsto dalla normativa applicabile. Prima di agire, le parti sono invitate a tentare una soluzione tramite il supporto.' },
    ]
  },
  cookies: {
    title: 'Cookie e tecnologie locali', eyebrow: 'Tecnologie necessarie', updated: `Ultimo aggiornamento: ${APP_INFO.legalLastUpdated}`,
    intro: 'Velior utilizza soltanto tecnologie necessarie al funzionamento, alla sicurezza e alla memorizzazione delle preferenze. Non utilizza cookie pubblicitari o di profilazione.',
    sections: [
      { title: 'Tecnologie utilizzate', body: 'Cookie tecnici, localStorage e strumenti equivalenti possono mantenere la sessione, ricordare tema e preferenze, conservare lo stato della PWA e registrare la presa visione degli avvisi.' },
      { title: 'Base giuridica', body: 'Le tecnologie strettamente necessarie non richiedono consenso preventivo perché indispensabili per fornire il servizio richiesto e garantirne la sicurezza.' },
      { title: 'Nessuna profilazione', body: 'Nella configurazione di lancio non sono presenti pubblicità, remarketing, pixel di profilazione o analytics facoltativi.' },
      { title: 'Gestione dal dispositivo', body: 'La cancellazione dei dati del sito può disconnettere l’account, eliminare preferenze locali o rendere necessario un nuovo accesso.' },
      { title: 'Funzioni future', body: 'Prima di introdurre tecnologie non necessarie, Velior aggiornerà questa pagina e, quando richiesto, presenterà un pannello di consenso granulare.' },
    ]
  },
  gdpr: {
    title: 'I tuoi diritti GDPR', eyebrow: 'Controllo dei dati', updated: `Ultimo aggiornamento: ${APP_INFO.legalLastUpdated}`,
    intro: 'Velior offre strumenti per esercitare i diritti previsti dagli articoli 15–22 del GDPR. Le richieste vengono verificate per proteggere l’account da accessi non autorizzati.',
    sections: [
      { title: 'Accesso', body: 'Puoi chiedere conferma dell’esistenza di dati personali, riceverne copia e conoscere finalità, categorie, destinatari, conservazione e origine.' },
      { title: 'Rettifica', body: 'Puoi correggere dati inesatti e completare quelli incompleti. Le informazioni modificabili direttamente nell’app possono essere aggiornate senza aprire una richiesta.' },
      { title: 'Cancellazione', body: 'Puoi eliminare definitivamente l’account dall’app. Alcuni dati possono essere conservati solo quando necessario per obblighi di legge o tutela di diritti.' },
      { title: 'Portabilità', body: 'Puoi esportare i dati forniti in un formato strutturato e leggibile da dispositivo automatico tramite le funzioni disponibili nell’app.' },
      { title: 'Limitazione', body: 'Nei casi previsti puoi chiedere che i dati siano conservati ma non ulteriormente utilizzati, salvo eccezioni di legge.' },
      { title: 'Opposizione e revoca', body: 'Puoi opporti ai trattamenti fondati sul legittimo interesse per motivi connessi alla tua situazione e revocare in ogni momento i consensi facoltativi.' },
      { title: 'Tempi e verifica', body: 'Le richieste vengono gestite senza ingiustificato ritardo e, di norma, entro un mese. Il termine può essere esteso nei casi previsti dal GDPR. Potrà essere richiesta una verifica dell’identità.' },
      { title: 'Come inviare una richiesta', body: `Usa la sezione Privacy e dati dell’app oppure scrivi a ${APP_INFO.privacyEmail}. Puoi inoltre presentare reclamo al Garante per la protezione dei dati personali.` },
    ]
  },
  security: {
    title: 'Sicurezza di Velior', eyebrow: 'Protezione del servizio', updated: `Ultimo aggiornamento: ${APP_INFO.legalLastUpdated}`,
    intro: 'La sicurezza viene considerata durante progettazione, sviluppo e gestione di Velior. Questa pagina descrive le misure principali senza pubblicare dettagli che potrebbero ridurne l’efficacia.',
    sections: [
      { title: 'Trasmissione protetta', body: 'Le comunicazioni tra dispositivo e servizi cloud avvengono tramite HTTPS/TLS quando correttamente distribuite negli ambienti di produzione.' },
      { title: 'Autenticazione', body: 'Le credenziali e le sessioni sono gestite tramite Supabase Auth. Le password non vengono mostrate o archiviate in chiaro da Velior.' },
      { title: 'Separazione dei dati', body: 'Le regole di accesso al database sono progettate affinché ogni utente possa accedere soltanto ai dati associati al proprio identificativo.' },
      { title: 'Minimizzazione', body: 'Velior raccoglie soltanto dati necessari alle funzioni offerte. I documenti importati non devono essere conservati oltre il tempo tecnico necessario all’elaborazione.' },
      { title: 'Fornitori', body: providerSummary },
      { title: 'Responsabilità dell’utente', body: 'Usa una password unica, proteggi il dispositivo, non condividere credenziali e disconnetti sessioni sospette. Nessun membro del supporto chiederà mai la password completa.' },
      { title: 'Segnalazione vulnerabilità', body: `Per segnalare in modo responsabile un problema di sicurezza scrivi a ${APP_INFO.securityEmail}, indicando passaggi di riproduzione e impatto, senza accedere a dati di terzi né interrompere il servizio.` },
      { title: 'Incidenti', body: 'In caso di violazione dei dati personali, saranno adottate le misure previste dal GDPR, incluse le notifiche all’autorità e agli interessati quando richieste.' },
    ]
  },
  contacts: {
    title: 'Contatti', eyebrow: 'Parla con Velior', intro: 'Usa il recapito più adatto alla richiesta. Non inviare password, codici di accesso o documenti finanziari completi tramite email.',
    sections: [
      { title: 'Assistenza', body: APP_INFO.supportEmail },
      { title: 'Privacy e diritti GDPR', body: APP_INFO.privacyEmail },
      { title: 'Sicurezza', body: APP_INFO.securityEmail },
      { title: 'Sito ufficiale', body: APP_INFO.websiteUrl },
      { title: 'Titolare', body: `${APP_INFO.ownerName} · ${APP_INFO.ownerAddress} · ${APP_INFO.ownerTaxId}` },
      { title: 'Tempi di risposta', body: 'Le richieste vengono prese in carico appena possibile. Le richieste relative ai diritti privacy seguono i termini previsti dal GDPR.' },
    ]
  },
  support: {
    title: 'Supporto Velior', eyebrow: 'Assistenza', intro: 'Per problemi di accesso o funzionamento usa il centro assistenza nell’app oppure i recapiti ufficiali.',
    sections: [
      { title: 'Email di assistenza', body: APP_INFO.supportEmail },
      { title: 'Centro assistenza', body: 'Gli utenti registrati possono aprire ticket, segnalare bug e proporre miglioramenti direttamente dall’app.' },
      { title: 'Cancellazione account', body: 'Accedi a Profilo e sicurezza e seleziona Elimina definitivamente l’account.' },
      { title: 'Versione', body: `${APP_INFO.name} ${APP_INFO.version} · ${APP_INFO.buildLabel}` },
    ]
  },
  'account-delete': {
    title: 'Cancellazione dell’account', eyebrow: 'Controllo dell’account', intro: 'Velior permette di avviare la cancellazione definitiva direttamente dall’app.',
    sections: [
      { title: 'Procedura', body: 'Accedi, apri Profilo e sicurezza, seleziona Elimina definitivamente l’account e completa le conferme richieste.' },
      { title: 'Effetti', body: 'L’operazione elimina account e dati associati, inclusi conti, movimenti, categorie e preferenze, salvo dati che devono essere conservati per obblighi legali o tutela di diritti.' },
      { title: 'Irreversibilità', body: 'Dopo il completamento la procedura non può essere annullata e i dati eliminati non possono essere recuperati.' },
      { title: 'Impossibilità di accesso', body: `Scrivi a ${APP_INFO.supportEmail}. Per proteggere i dati potrà essere richiesta una verifica dell’identità.` },
    ]
  },
  licenses: {
    title: 'Licenze Open Source', eyebrow: 'Attribuzioni', intro: 'Velior utilizza software open source. I diritti sui singoli progetti restano dei rispettivi autori e contributori.',
    sections: [
      { title: 'Componenti principali', body: 'React, React DOM, TypeScript, Vite, Tailwind CSS, Supabase JS, Lucide React, PDF.js, Tesseract.js, jsPDF e jsPDF-AutoTable.' },
      { title: 'Licenze', body: 'Le licenze e gli avvisi applicabili sono quelli inclusi nei pacchetti distribuiti e nei relativi repository. package.json e package-lock.json identificano versioni e dipendenze effettive della build.' },
      { title: 'Marchi di terzi', body: 'I nomi dei progetti sono citati esclusivamente a fini di attribuzione e non implicano sponsorizzazione o approvazione.' },
      { title: 'Richieste', body: `Per informazioni sulle attribuzioni scrivi a ${APP_INFO.supportEmail}.` },
    ]
  },
  about: {
    title: 'Chi siamo', eyebrow: 'La visione di Velior', intro: 'Velior nasce per rendere la gestione delle finanze personali più semplice, leggibile e rispettosa della privacy.',
    sections: [
      { title: 'La missione', body: 'Offrire uno spazio ordinato in cui comprendere conti e movimenti senza trasformare la complessità finanziaria in ulteriore confusione.' },
      { title: 'Principi', body: 'Chiarezza, controllo dell’utente, minimizzazione dei dati, sicurezza e miglioramento continuo guidano lo sviluppo del prodotto.' },
      { title: 'Indipendenza', body: 'Velior è uno strumento informativo: non vende prodotti finanziari e non sostituisce professionisti qualificati.' },
      { title: 'Origine', body: 'Velior è progettato e sviluppato in Italia.' },
      { title: 'Versione', body: `${APP_INFO.version} · ${APP_INFO.buildLabel}` },
    ]
  },
}

const footerLinks: Array<[LegalPageName, string]> = [
  ['privacy', 'Privacy'], ['terms', 'Termini'], ['cookies', 'Cookie'], ['gdpr', 'GDPR'], ['security', 'Sicurezza'], ['contacts', 'Contatti'], ['licenses', 'Licenze'], ['about', 'Chi siamo']
]

export function LegalPage({ page }: LegalPageProps) {
  const item = content[page]
  return <main className="min-h-screen bg-[#f4f7fb] px-4 py-8 text-slate-950 sm:px-5 sm:py-10">
    <div className="mx-auto max-w-3xl">
      <a href="/" className="text-sm font-semibold text-blue-700 hover:text-blue-600">← Torna al sito Velior</a>
      {LEGAL_PLACEHOLDERS_PENDING && <div className="mt-5 rounded-2xl border border-amber-300 bg-amber-50 px-4 py-3 text-sm leading-6 text-amber-950"><strong>Configurazione non ancora pubblicabile:</strong> titolare, indirizzo, identificativo fiscale, dominio ed email ufficiali sono ancora segnaposto. Sostituiscili nel file <code className="rounded bg-amber-100 px-1">src/config/appInfo.ts</code> prima dell’invio ad Apple.</div>}
      <article className="mt-5 rounded-[30px] border border-slate-200 bg-white p-6 shadow-xl shadow-slate-900/5 sm:p-9">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-blue-600">{item.eyebrow}</p>
        <h1 className="mt-3 text-3xl font-semibold tracking-[-0.04em] sm:text-4xl">{item.title}</h1>
        {item.updated && <p className="mt-3 text-xs font-medium text-slate-400">{item.updated}</p>}
        <p className="mt-4 leading-7 text-slate-600">{item.intro}</p>
        <div className="mt-8 space-y-8">{item.sections.map(section => <section key={section.title}><h2 className="text-lg font-semibold text-slate-950">{section.title}</h2><p className="mt-2 whitespace-pre-line leading-7 text-slate-600">{section.body}</p></section>)}</div>
        <nav className="mt-10 flex flex-wrap gap-x-5 gap-y-3 border-t border-slate-200 pt-6 text-sm font-medium text-slate-500" aria-label="Documenti legali">{footerLinks.map(([href, label]) => <a key={href} href={`/${href}`} className="hover:text-blue-700">{label}</a>)}</nav>
      </article>
      <p className="px-3 py-5 text-center text-xs text-slate-400">© 2026 {APP_INFO.name}. Tutti i diritti riservati.</p>
    </div>
  </main>
}
