import { ArrowRight, BarChart3, CalendarDays, Check, FileUp, LineChart, LockKeyhole, ShieldCheck, Sparkles, WalletCards } from 'lucide-react'

type LandingPageProps = { signedIn: boolean }

const features = [
  { icon: WalletCards, title: 'Tutti i conti in un solo posto', text: 'Organizza conti, carte e disponibilità con una panoramica semplice e sempre aggiornata.' },
  { icon: BarChart3, title: 'Budget facili da seguire', text: 'Imposta limiti di spesa, controlla l’andamento e capisci subito dove puoi migliorare.' },
  { icon: FileUp, title: 'Importa i tuoi movimenti', text: 'Carica gli estratti conto e riduci il tempo necessario per registrare le operazioni.' },
  { icon: LineChart, title: 'Statistiche davvero utili', text: 'Analizza entrate, uscite, categorie e tendenze senza fogli di calcolo complicati.' },
  { icon: CalendarDays, title: 'Ricorrenze sotto controllo', text: 'Tieni traccia di abbonamenti, rate e movimenti ricorrenti prima che arrivino.' },
  { icon: LockKeyhole, title: 'Dati separati e protetti', text: 'Ogni account può accedere esclusivamente ai propri dati finanziari.' },
]

export function LandingPage({ signedIn }: LandingPageProps) {
  return (
    <main className="landing-page min-h-screen overflow-hidden bg-[#f5f8fc] text-slate-950">
      <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/85 backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-5 sm:px-8">
          <a href="/" className="flex items-center gap-3" aria-label="Velior home">
            <span className="grid h-10 w-10 place-items-center rounded-2xl bg-gradient-to-br from-blue-500 to-cyan-400 shadow-lg shadow-blue-500/20">
              <span className="grid h-6 w-6 place-items-center rounded-full border-2 border-slate-950 text-[11px] font-black text-slate-950">$</span>
            </span>
            <span>
              <span className="block text-lg font-bold leading-none tracking-[-0.03em]">Velior</span>
              <span className="mt-1 block text-[11px] font-medium text-slate-500">Patrimonio personale</span>
            </span>
          </a>

          <nav className="hidden items-center gap-7 text-sm font-medium text-slate-600 md:flex">
            <a href="#funzioni" className="transition hover:text-slate-950">Funzioni</a>
            <a href="#sicurezza" className="transition hover:text-slate-950">Sicurezza</a>
            <a href="/support" className="transition hover:text-slate-950">Supporto</a>
          </nav>

          <a href="/app" className="inline-flex items-center gap-2 rounded-xl bg-slate-950 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-slate-800">
            {signedIn ? 'Apri Velior' : 'Accedi'} <ArrowRight size={16} />
          </a>
        </div>
      </header>

      <section className="relative">
        <div className="pointer-events-none absolute inset-0 overflow-hidden">
          <div className="absolute -right-28 -top-24 h-96 w-96 rounded-full bg-blue-300/25 blur-3xl" />
          <div className="absolute -left-40 top-72 h-80 w-80 rounded-full bg-cyan-200/25 blur-3xl" />
        </div>
        <div className="relative mx-auto grid max-w-7xl items-center gap-12 px-5 py-20 sm:px-8 sm:py-28 lg:grid-cols-[1.05fr_.95fr] lg:py-32">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full border border-blue-200 bg-blue-50 px-3 py-1.5 text-xs font-semibold text-blue-700">
              <Sparkles size={14} /> La tua finanza, finalmente chiara
            </div>
            <h1 className="mt-6 max-w-3xl text-5xl font-bold leading-[1.02] tracking-[-0.055em] sm:text-6xl lg:text-7xl">
              Prendi il controllo dei tuoi soldi.
            </h1>
            <p className="mt-6 max-w-2xl text-lg leading-8 text-slate-600 sm:text-xl">
              Velior riunisce conti, movimenti, budget e obiettivi in un’unica esperienza semplice, ordinata e pensata per la vita reale.
            </p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <a href="/app" className="inline-flex items-center justify-center gap-2 rounded-2xl bg-blue-600 px-6 py-3.5 text-sm font-semibold text-white shadow-xl shadow-blue-600/20 transition hover:bg-blue-700">
                {signedIn ? 'Vai alla dashboard' : 'Inizia gratuitamente'} <ArrowRight size={17} />
              </a>
              <a href="#funzioni" className="inline-flex items-center justify-center rounded-2xl border border-slate-300 bg-white px-6 py-3.5 text-sm font-semibold text-slate-800 transition hover:border-slate-400 hover:bg-slate-50">
                Scopri le funzioni
              </a>
            </div>
            <div className="mt-8 flex flex-wrap gap-x-6 gap-y-3 text-sm text-slate-600">
              {['Nessuna carta richiesta', 'Pensata per iPhone', 'Dati sempre tuoi'].map(item => (
                <span key={item} className="flex items-center gap-2"><Check size={16} className="text-emerald-600" />{item}</span>
              ))}
            </div>
          </div>

          <div className="relative mx-auto w-full max-w-xl">
            <div className="absolute -inset-5 rounded-[38px] bg-gradient-to-br from-blue-500/15 to-cyan-300/10 blur-2xl" />
            <div className="relative overflow-hidden rounded-[32px] border border-white bg-white p-4 shadow-[0_32px_100px_rgba(30,64,175,.16)] sm:p-5">
              <div className="rounded-[24px] bg-[#edf4fc] p-5 sm:p-7">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-[.18em] text-slate-500">Panoramica</p>
                    <h2 className="mt-2 text-2xl font-bold tracking-[-.04em]">Il tuo patrimonio</h2>
                  </div>
                  <div className="grid h-11 w-11 place-items-center rounded-2xl bg-white shadow-sm"><WalletCards className="text-blue-600" size={22} /></div>
                </div>
                <div className="mt-6 rounded-3xl bg-gradient-to-br from-blue-600 to-blue-500 p-6 text-white shadow-lg shadow-blue-500/20">
                  <p className="text-sm text-blue-100">Saldo totale</p>
                  <p className="mt-2 text-4xl font-bold tracking-[-.04em]">€ 18.420,00</p>
                  <div className="mt-5 flex items-center justify-between text-sm"><span className="text-blue-100">Questo mese</span><span className="rounded-full bg-white/15 px-3 py-1 font-semibold">+ € 1.240</span></div>
                </div>
                <div className="mt-4 grid grid-cols-2 gap-4">
                  <div className="rounded-3xl bg-white p-4 shadow-sm"><p className="text-xs font-medium text-slate-500">Entrate</p><p className="mt-2 text-xl font-bold text-emerald-700">€ 3.250</p></div>
                  <div className="rounded-3xl bg-white p-4 shadow-sm"><p className="text-xs font-medium text-slate-500">Uscite</p><p className="mt-2 text-xl font-bold text-rose-700">€ 2.010</p></div>
                </div>
                <div className="mt-4 rounded-3xl bg-white p-5 shadow-sm">
                  <div className="flex items-center justify-between"><p className="font-semibold">Budget mensile</p><p className="text-sm font-semibold text-blue-700">64%</p></div>
                  <div className="mt-4 h-2.5 overflow-hidden rounded-full bg-slate-100"><div className="h-full w-[64%] rounded-full bg-blue-600" /></div>
                  <p className="mt-3 text-xs text-slate-500">€ 960 disponibili su € 2.650</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section id="funzioni" className="border-y border-slate-200 bg-white py-20 sm:py-24">
        <div className="mx-auto max-w-7xl px-5 sm:px-8">
          <div className="max-w-2xl">
            <p className="text-sm font-bold uppercase tracking-[.18em] text-blue-600">Tutto ciò che serve</p>
            <h2 className="mt-4 text-4xl font-bold tracking-[-.045em] sm:text-5xl">Una visione completa, senza complicazioni.</h2>
            <p className="mt-5 text-lg leading-8 text-slate-600">Ogni funzione di Velior è progettata per aiutarti a capire meglio il presente e prendere decisioni più consapevoli.</p>
          </div>
          <div className="mt-12 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {features.map(({ icon: Icon, title, text }) => (
              <article key={title} className="rounded-[28px] border border-slate-200 bg-slate-50/70 p-6 transition hover:-translate-y-1 hover:border-blue-200 hover:bg-white hover:shadow-xl hover:shadow-blue-900/5">
                <div className="grid h-12 w-12 place-items-center rounded-2xl bg-blue-100 text-blue-700"><Icon size={22} /></div>
                <h3 className="mt-5 text-xl font-bold tracking-[-.025em]">{title}</h3>
                <p className="mt-3 leading-7 text-slate-600">{text}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section id="sicurezza" className="py-20 sm:py-24">
        <div className="mx-auto grid max-w-7xl gap-8 px-5 sm:px-8 lg:grid-cols-2">
          <div className="rounded-[32px] bg-slate-950 p-8 text-white sm:p-10">
            <ShieldCheck size={34} className="text-blue-400" />
            <h2 className="mt-6 text-3xl font-bold tracking-[-.04em]">I tuoi dati restano sotto il tuo controllo.</h2>
            <p className="mt-4 leading-7 text-slate-300">Velior usa autenticazione sicura e regole di accesso che separano i dati di ogni utente. Puoi inoltre eliminare direttamente dall’app il tuo account e le informazioni associate.</p>
          </div>
          <div className="rounded-[32px] border border-slate-200 bg-white p-8 sm:p-10">
            <p className="text-sm font-bold uppercase tracking-[.18em] text-blue-600">Trasparenza</p>
            <h2 className="mt-4 text-3xl font-bold tracking-[-.04em]">Niente promesse nascoste.</h2>
            <p className="mt-4 leading-7 text-slate-600">Velior è uno strumento di organizzazione finanziaria personale. Non è una banca e non fornisce consulenza finanziaria, fiscale o legale.</p>
            <div className="mt-7 flex flex-wrap gap-3 text-sm font-semibold">
              <a href="/privacy" className="rounded-xl bg-slate-100 px-4 py-2.5 text-slate-800 hover:bg-slate-200">Privacy</a>
              <a href="/terms" className="rounded-xl bg-slate-100 px-4 py-2.5 text-slate-800 hover:bg-slate-200">Termini</a>
              <a href="/cookies" className="rounded-xl bg-slate-100 px-4 py-2.5 text-slate-800 hover:bg-slate-200">Cookie</a>
              <a href="/account-delete" className="rounded-xl bg-slate-100 px-4 py-2.5 text-slate-800 hover:bg-slate-200">Cancellazione account</a>
            </div>
          </div>
        </div>
      </section>

      <section className="px-5 pb-20 sm:px-8 sm:pb-24">
        <div className="mx-auto max-w-7xl overflow-hidden rounded-[34px] bg-gradient-to-br from-blue-600 to-cyan-500 px-7 py-12 text-center text-white shadow-2xl shadow-blue-600/20 sm:px-12 sm:py-16">
          <h2 className="text-4xl font-bold tracking-[-.045em] sm:text-5xl">Inizia a vedere i tuoi soldi con più chiarezza.</h2>
          <p className="mx-auto mt-5 max-w-2xl text-lg leading-8 text-blue-50">Crea il tuo account Velior e organizza la tua vita finanziaria in un unico posto.</p>
          <a href="/app" className="mt-8 inline-flex items-center gap-2 rounded-2xl bg-white px-6 py-3.5 text-sm font-bold text-blue-700 transition hover:bg-blue-50">
            {signedIn ? 'Apri la dashboard' : 'Crea il tuo account'} <ArrowRight size={17} />
          </a>
        </div>
      </section>

      <footer className="border-t border-slate-200 bg-white">
        <div className="mx-auto flex max-w-7xl flex-col gap-5 px-5 py-8 text-sm text-slate-500 sm:flex-row sm:items-center sm:justify-between sm:px-8">
          <p>© {new Date().getFullYear()} Velior. Tutti i diritti riservati.</p>
          <div className="flex flex-wrap gap-5">
            <a href="/privacy" className="hover:text-slate-900">Privacy</a>
            <a href="/terms" className="hover:text-slate-900">Termini</a>
            <a href="/cookies" className="hover:text-slate-900">Cookie</a>
            <a href="/licenses" className="hover:text-slate-900">Licenze</a>
            <a href="/support" className="hover:text-slate-900">Supporto</a>
            <a href="/account-delete" className="hover:text-slate-900">Elimina account</a>
          </div>
        </div>
      </footer>
    </main>
  )
}
