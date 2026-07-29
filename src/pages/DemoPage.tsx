import { useMemo, useState } from 'react'
import { BarChart3, CalendarDays, CreditCard, Gauge, Landmark, LogOut, Menu, PiggyBank, Plus, Repeat2, Search, Target, Tags, TrendingUp, Upload, WalletCards, X } from 'lucide-react'

type DemoPageProps = {
  onExit: () => void
  onCreateAccount: () => void
}

const navigation = [
  ['Panoramica', Gauge], ['Conti', WalletCards], ['Movimenti', CreditCard], ['Ricorrenti', Repeat2],
  ['Calendario', CalendarDays], ['Importa', Upload], ['Categorie', Tags], ['Budget', PiggyBank],
  ['Investimenti', TrendingUp], ['Obiettivi', Target],
] as const

const movements = [
  { name: 'Stipendio', category: 'Entrate', amount: 2350, kind: 'income', date: '27 luglio' },
  { name: 'Affitto', category: 'Casa', amount: -780, kind: 'expense', date: '25 luglio' },
  { name: 'Esselunga', category: 'Spesa', amount: -86.4, kind: 'expense', date: '23 luglio' },
  { name: 'Palestra', category: 'Sport', amount: -45, kind: 'expense', date: '21 luglio' },
]

const format = (value: number) => new Intl.NumberFormat('it-IT', { style: 'currency', currency: 'EUR' }).format(value)

export function DemoPage({ onExit, onCreateAccount }: DemoPageProps) {
  const [active, setActive] = useState('Panoramica')
  const [mobileOpen, setMobileOpen] = useState(false)
  const [toast, setToast] = useState('')
  const balance = useMemo(() => 12840.5, [])

  function protectedAction() {
    setToast('Crea un account gratuito per salvare e sincronizzare i tuoi dati.')
    window.setTimeout(() => setToast(''), 3800)
  }

  const sidebar = (
    <div className="flex h-full flex-col">
      <div className="flex items-center gap-3 px-3 py-2">
        <div className="grid h-11 w-11 place-items-center rounded-2xl bg-gradient-to-br from-blue-300 to-cyan-400 text-slate-950"><Landmark size={22} /></div>
        <div><p className="font-semibold text-white">Velior</p><p className="text-xs text-slate-500">Modalità demo</p></div>
      </div>
      <nav className="mt-6 space-y-1">{navigation.map(([label, Icon]) => <button key={label} type="button" onClick={() => { setActive(label); setMobileOpen(false) }} className={`flex w-full items-center gap-3 rounded-2xl px-3 py-3 text-sm transition ${active === label ? 'bg-blue-400/15 text-blue-200' : 'text-slate-400 hover:bg-white/[0.04] hover:text-white'}`}><Icon size={18} />{label}</button>)}</nav>
      <div className="mt-auto space-y-2 pt-6"><button type="button" onClick={onCreateAccount} className="w-full rounded-2xl bg-blue-400 px-4 py-3 text-sm font-semibold text-slate-950">Crea account gratuito</button><button type="button" onClick={onExit} className="flex w-full items-center justify-center gap-2 rounded-2xl border border-white/10 px-4 py-3 text-sm text-slate-300"><LogOut size={16} />Esci dalla demo</button></div>
    </div>
  )

  return <div className="min-h-screen bg-[#070b16] text-slate-100">
    <aside className="fixed inset-y-0 left-0 z-40 hidden w-72 border-r border-white/[0.06] bg-[#090e1b] p-5 lg:block">{sidebar}</aside>
    {mobileOpen && <div className="fixed inset-0 z-50 bg-black/70 lg:hidden"><aside className="h-full w-[86%] max-w-sm bg-[#090e1b] p-5"><button type="button" aria-label="Chiudi menu" onClick={() => setMobileOpen(false)} className="absolute right-5 top-5 rounded-xl border border-white/10 p-2 text-slate-300"><X size={20}/></button>{sidebar}</aside></div>}
    <div className="lg:pl-72">
      <header className="sticky top-0 z-30 border-b border-white/[0.06] bg-[#070b16]/90 backdrop-blur-xl"><div className="flex h-20 items-center gap-3 px-4 sm:px-7 xl:px-10"><button type="button" onClick={() => setMobileOpen(true)} className="rounded-xl border border-white/10 p-2.5 lg:hidden"><Menu size={20}/></button><div className="flex max-w-md flex-1 items-center gap-3 rounded-2xl border border-white/[0.07] bg-white/[0.025] px-4 py-3"><Search size={17} className="text-slate-600"/><input aria-label="Cerca nella demo" placeholder="Cerca nella demo…" className="min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-slate-600"/></div><span className="hidden rounded-full border border-blue-300/20 bg-blue-400/10 px-3 py-1.5 text-xs text-blue-200 sm:inline">Dati dimostrativi</span><button type="button" onClick={onCreateAccount} className="rounded-xl bg-blue-400 px-3 py-2 text-xs font-semibold text-slate-950 sm:px-4 sm:text-sm">Registrati</button></div></header>
      <main className="px-4 py-7 sm:px-7 xl:px-10 xl:py-10">
        <div className="mb-7 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between"><div><p className="text-xs font-semibold uppercase tracking-[0.22em] text-blue-300">Velior v2.17.0 · Demo</p><h1 className="mt-2 text-3xl font-semibold sm:text-4xl">{active === 'Panoramica' ? 'Buongiorno, Alex' : active}</h1><p className="mt-2 text-slate-400">Esplora liberamente con dati fittizi. Nessuna informazione viene salvata online.</p></div>{active === 'Panoramica' && <button type="button" onClick={protectedAction} className="flex items-center justify-center gap-2 rounded-2xl border border-blue-300/25 bg-blue-400/10 px-4 py-3 text-sm text-blue-200"><Plus size={17}/>Personalizza Home</button>}</div>

        {active === 'Panoramica' ? <div className="space-y-5">
          <section className="overflow-hidden rounded-[30px] border border-white/[0.08] bg-gradient-to-br from-white/[0.07] to-blue-400/[0.06] p-5 sm:p-7"><div className="flex flex-col gap-6 lg:flex-row lg:items-start lg:justify-between"><div><p className="text-xs uppercase tracking-[0.2em] text-slate-400">Patrimonio disponibile</p><p className="mt-3 text-4xl font-semibold sm:text-5xl">{format(balance)}</p><p className="mt-3 text-sm text-emerald-300">+ 620,40 € questo mese</p></div><div className="grid grid-cols-2 gap-3 sm:grid-cols-3"><div className="rounded-2xl border border-white/[0.07] bg-black/15 p-4"><p className="text-xs text-slate-500">Entrate</p><p className="mt-2 font-semibold text-emerald-300">2.550 €</p></div><div className="rounded-2xl border border-white/[0.07] bg-black/15 p-4"><p className="text-xs text-slate-500">Uscite</p><p className="mt-2 font-semibold text-rose-300">1.929,60 €</p></div><div className="col-span-2 rounded-2xl border border-white/[0.07] bg-black/15 p-4 sm:col-span-1"><p className="text-xs text-slate-500">Risparmio</p><p className="mt-2 font-semibold text-blue-200">24%</p></div></div></div></section>
          <div className="grid gap-5 xl:grid-cols-[1.35fr_.65fr]"><section className="rounded-[28px] border border-white/[0.08] bg-white/[0.025] p-5 sm:p-6"><div className="flex items-center justify-between"><div><p className="text-xs uppercase tracking-[0.18em] text-slate-500">Movimenti recenti</p><h2 className="mt-2 text-xl font-semibold">Ultime operazioni</h2></div><button type="button" onClick={() => setActive('Movimenti')} className="text-sm text-blue-300">Vedi tutti</button></div><div className="mt-5 divide-y divide-white/[0.06]">{movements.map(item => <div key={item.name} className="flex items-center gap-3 py-4"><div className="grid h-11 w-11 place-items-center rounded-2xl bg-white/[0.045]"><CreditCard size={18} className="text-slate-400"/></div><div className="min-w-0 flex-1"><p className="font-medium">{item.name}</p><p className="text-xs text-slate-500">{item.category} · {item.date}</p></div><p className={`font-semibold ${item.kind === 'income' ? 'text-emerald-300' : 'text-rose-300'}`}>{item.amount > 0 ? '+' : ''}{format(item.amount)}</p></div>)}</div></section><section className="rounded-[28px] border border-white/[0.08] bg-white/[0.025] p-5 sm:p-6"><p className="text-xs uppercase tracking-[0.18em] text-slate-500">Obiettivo principale</p><h2 className="mt-2 text-xl font-semibold">Viaggio in Giappone</h2><p className="mt-1 text-sm text-slate-500">2.400 € di 5.000 €</p><div className="mt-6 h-3 overflow-hidden rounded-full bg-white/[0.07]"><div className="h-full w-[48%] rounded-full bg-blue-400"/></div><p className="mt-3 text-3xl font-semibold">48%</p><p className="mt-1 text-sm text-slate-500">Mancano 2.600 €</p><button type="button" onClick={protectedAction} className="mt-6 w-full rounded-2xl border border-white/10 px-4 py-3 text-sm text-slate-200">Aggiorna obiettivo</button></section></div>
        </div> : <DemoSection active={active} onProtectedAction={protectedAction} />}
      </main>
    </div>
    {toast && <div className="fixed bottom-5 left-1/2 z-[80] w-[calc(100%-32px)] max-w-md -translate-x-1/2 rounded-2xl border border-blue-300/20 bg-[#111a2b] p-4 text-center text-sm text-blue-100 shadow-2xl">{toast}<button type="button" onClick={onCreateAccount} className="ml-2 font-semibold underline">Registrati</button></div>}
  </div>
}

function DemoSection({ active, onProtectedAction }: { active: string; onProtectedAction: () => void }) {
  const descriptions: Record<string, string> = {
    Conti: 'Tutti i tuoi conti in un unico posto.', Movimenti: 'Analizza entrate e uscite con filtri intelligenti.', Ricorrenti: 'Controlla abbonamenti e pagamenti periodici.', Calendario: 'Visualizza scadenze e movimenti futuri.', Importa: 'Importa estratti conto PDF o fotografie.', Categorie: 'Organizza automaticamente ogni movimento.', Budget: 'Imposta limiti mensili per categoria.', Investimenti: 'Monitora il valore del tuo portafoglio.', Obiettivi: 'Pianifica i tuoi prossimi traguardi.'
  }
  return <section className="rounded-[30px] border border-white/[0.08] bg-white/[0.025] p-6 sm:p-8"><div className="grid max-w-3xl gap-6 md:grid-cols-[1fr_auto] md:items-center"><div><BarChart3 size={34} className="text-blue-300"/><h2 className="mt-5 text-2xl font-semibold">{active} in modalità demo</h2><p className="mt-3 text-slate-400">{descriptions[active] || 'Esplora questa sezione con dati dimostrativi.'}</p><p className="mt-2 text-sm text-slate-500">Le modifiche effettuate durante la prova sono temporanee e non vengono inviate a Supabase.</p></div><button type="button" onClick={onProtectedAction} className="rounded-2xl bg-blue-400 px-5 py-3 font-semibold text-slate-950">Prova ad aggiungere</button></div></section>
}
