import { useMemo, useState } from 'react'
import {
  ArrowDownLeft, ArrowUpRight, CalendarDays, ChevronRight, CircleDollarSign, CreditCard,
  Gauge, LogIn, Menu, PiggyBank, Repeat2, Target, TrendingUp, WalletCards, X,
} from 'lucide-react'

const sections = ['Panoramica', 'Conti', 'Movimenti', 'Ricorrenti', 'Calendario', 'Categorie', 'Budget', 'Investimenti', 'Obiettivi'] as const
type Section = typeof sections[number]

const transactions = [
  { id: 1, title: 'Stipendio', category: 'Entrate', date: '27 luglio', amount: 2450, kind: 'income' as const },
  { id: 2, title: 'Affitto', category: 'Casa', date: '26 luglio', amount: 850, kind: 'expense' as const },
  { id: 3, title: 'Supermercato', category: 'Alimentari', date: '25 luglio', amount: 86.4, kind: 'expense' as const },
  { id: 4, title: 'Palestra', category: 'Sport', date: '23 luglio', amount: 45, kind: 'expense' as const },
]

const money = (value: number) => new Intl.NumberFormat('it-IT', { style: 'currency', currency: 'EUR' }).format(value)

export function DemoPage({ onExit, onCreateAccount }: { onExit: () => void; onCreateAccount: () => void }) {
  const [active, setActive] = useState<Section>('Panoramica')
  const [mobileOpen, setMobileOpen] = useState(false)
  const [notice, setNotice] = useState('')
  const totals = useMemo(() => ({ balance: 8240, income: 2450, expenses: 1236.4, savings: 1213.6 }), [])

  function navigate(section: Section) {
    setActive(section)
    setMobileOpen(false)
    setNotice('')
  }

  function lockedAction() {
    setNotice('Crea un account gratuito per salvare e sincronizzare i tuoi dati.')
  }

  const nav = (
    <div className="flex h-full flex-col">
      <div className="flex items-center gap-3 px-5 py-6">
        <div className="grid h-10 w-10 place-items-center rounded-2xl bg-blue-400 text-slate-950"><CircleDollarSign size={23} /></div>
        <div><p className="font-semibold text-white">Velior</p><p className="text-xs text-slate-500">Modalità demo</p></div>
      </div>
      <nav className="space-y-1 px-3">
        {sections.map(section => {
          const Icon = section === 'Panoramica' ? Gauge : section === 'Conti' ? WalletCards : section === 'Movimenti' ? CreditCard : section === 'Ricorrenti' ? Repeat2 : section === 'Calendario' ? CalendarDays : section === 'Budget' ? PiggyBank : section === 'Investimenti' ? TrendingUp : section === 'Obiettivi' ? Target : ChevronRight
          return <button key={section} type="button" onClick={() => navigate(section)} className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm transition ${active === section ? 'bg-blue-400/15 text-blue-200' : 'text-slate-400 hover:bg-white/5 hover:text-white'}`}><Icon size={18} /><span>{section}</span></button>
        })}
      </nav>
      <div className="mt-auto space-y-2 border-t border-white/10 p-4">
        <button type="button" onClick={onCreateAccount} className="flex w-full items-center justify-center gap-2 rounded-xl bg-blue-400 px-4 py-3 text-sm font-semibold text-slate-950"><LogIn size={17} />Crea account gratuito</button>
        <button type="button" onClick={onExit} className="w-full rounded-xl border border-white/10 px-4 py-2.5 text-sm text-slate-300 hover:bg-white/5">Esci dalla demo</button>
      </div>
    </div>
  )

  return <div className="min-h-screen bg-[#070b16] text-slate-100">
    <aside className="fixed inset-y-0 left-0 hidden w-72 border-r border-white/[0.07] bg-[#090e1b] lg:block">{nav}</aside>
    {mobileOpen && <div className="fixed inset-0 z-50 bg-black/70 lg:hidden"><aside className="h-full w-[min(86vw,320px)] bg-[#090e1b]"><button type="button" aria-label="Chiudi menu" onClick={() => setMobileOpen(false)} className="absolute right-4 top-4 rounded-xl border border-white/10 p-2"><X size={18} /></button>{nav}</aside></div>}
    <div className="lg:pl-72">
      <header className="sticky top-0 z-30 border-b border-white/[0.07] bg-[#070b16]/90 backdrop-blur-xl">
        <div className="flex h-20 items-center gap-3 px-4 sm:px-7">
          <button type="button" aria-label="Apri menu" onClick={() => setMobileOpen(true)} className="rounded-xl border border-white/10 p-2.5 lg:hidden"><Menu size={19} /></button>
          <div><p className="text-sm font-medium text-white">{active}</p><p className="text-xs text-slate-500">Dati dimostrativi — nessun dato reale viene salvato</p></div>
          <button type="button" onClick={onCreateAccount} className="ml-auto hidden rounded-xl bg-blue-400 px-4 py-2.5 text-sm font-semibold text-slate-950 sm:block">Crea account</button>
        </div>
      </header>
      <main className="px-4 py-7 sm:px-7 xl:px-10">
        {notice && <div className="mb-5 flex items-center justify-between gap-4 rounded-2xl border border-blue-300/20 bg-blue-400/10 p-4 text-sm text-blue-100"><span>{notice}</span><button type="button" onClick={onCreateAccount} className="shrink-0 font-semibold underline">Registrati</button></div>}

        {active === 'Panoramica' && <div className="space-y-6">
          <div><p className="text-sm uppercase tracking-[0.2em] text-blue-300">Velior demo</p><h1 className="mt-2 text-3xl font-semibold sm:text-4xl">Ciao, Giulia</h1><p className="mt-2 text-slate-400">Esplora una panoramica completa con dati finanziari di esempio.</p></div>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {[['Patrimonio', totals.balance], ['Entrate mese', totals.income], ['Uscite mese', totals.expenses], ['Risparmio', totals.savings]].map(([label, value]) => <div key={String(label)} className="rounded-3xl border border-white/[0.08] bg-white/[0.035] p-5"><p className="text-sm text-slate-500">{label}</p><p className="mt-3 text-2xl font-semibold">{money(Number(value))}</p></div>)}
          </div>
          <div className="grid gap-5 xl:grid-cols-[1.4fr_1fr]">
            <section className="rounded-3xl border border-white/[0.08] bg-white/[0.03] p-5 sm:p-6"><div className="flex items-center justify-between"><div><p className="text-sm text-slate-500">Andamento mensile</p><h2 className="mt-1 text-xl font-semibold">Stai risparmiando il 49,5%</h2></div><TrendingUp className="text-emerald-300" /></div><div className="mt-7 h-3 overflow-hidden rounded-full bg-white/10"><div className="h-full w-[49.5%] rounded-full bg-blue-400" /></div><p className="mt-3 text-sm text-slate-400">Hai messo da parte {money(totals.savings)} questo mese.</p></section>
            <section className="rounded-3xl border border-white/[0.08] bg-white/[0.03] p-5 sm:p-6"><p className="text-sm text-slate-500">Obiettivo principale</p><div className="mt-4 flex items-center gap-3"><div className="grid h-12 w-12 place-items-center rounded-2xl bg-blue-400/15 text-2xl">✈️</div><div><p className="font-semibold">Viaggio in Giappone</p><p className="text-sm text-slate-500">2.400 € di 5.000 €</p></div></div><div className="mt-5 h-2 overflow-hidden rounded-full bg-white/10"><div className="h-full w-[48%] bg-blue-400" /></div></section>
          </div>
          <section className="rounded-3xl border border-white/[0.08] bg-white/[0.03] p-5 sm:p-6"><div className="flex items-center justify-between"><div><p className="text-sm text-slate-500">Ultimi movimenti</p><h2 className="mt-1 text-xl font-semibold">Attività recente</h2></div><button type="button" onClick={() => navigate('Movimenti')} className="text-sm text-blue-300">Vedi tutti</button></div><div className="mt-4 divide-y divide-white/[0.07]">{transactions.map(tx => <div key={tx.id} className="flex items-center gap-3 py-4"><div className={`grid h-10 w-10 place-items-center rounded-xl ${tx.kind === 'income' ? 'bg-emerald-400/10 text-emerald-300' : 'bg-rose-400/10 text-rose-300'}`}>{tx.kind === 'income' ? <ArrowDownLeft size={18} /> : <ArrowUpRight size={18} />}</div><div className="min-w-0 flex-1"><p className="font-medium">{tx.title}</p><p className="text-xs text-slate-500">{tx.category} · {tx.date}</p></div><p className={`font-semibold ${tx.kind === 'income' ? 'text-emerald-300' : 'text-rose-300'}`}>{tx.kind === 'income' ? '+' : '-'}{money(tx.amount)}</p></div>)}</div></section>
        </div>}

        {active === 'Conti' && <DemoList title="I tuoi conti" subtitle="Una vista unificata delle disponibilità" action="Aggiungi conto" onAction={lockedAction} items={[['Conto principale', 'Banca', '6.420,00 €'], ['Carta spese', 'Carta', '820,00 €'], ['Risparmi', 'Deposito', '1.000,00 €']]} />}
        {active === 'Movimenti' && <DemoTransactions onAction={lockedAction} />}
        {active === 'Ricorrenti' && <DemoList title="Pagamenti ricorrenti" subtitle="Controlla le prossime scadenze" action="Nuova ricorrenza" onAction={lockedAction} items={[['Affitto', 'Ogni mese · giorno 1', '-850,00 €'], ['Netflix', 'Ogni mese · giorno 12', '-17,99 €'], ['Stipendio', 'Ogni mese · giorno 27', '+2.450,00 €']]} />}
        {active === 'Calendario' && <DemoCalendar onAction={lockedAction} />}
        {active === 'Categorie' && <DemoList title="Categorie" subtitle="Organizza entrate e uscite" action="Nuova categoria" onAction={lockedAction} items={[['🏠 Casa', '3 movimenti', '850,00 €'], ['🛒 Alimentari', '8 movimenti', '286,40 €'], ['🏋️ Sport', '2 movimenti', '100,00 €']]} />}
        {active === 'Budget' && <DemoList title="Budget mensili" subtitle="Mantieni le spese sotto controllo" action="Nuovo budget" onAction={lockedAction} items={[['Alimentari', '286 € di 400 €', '72%'], ['Tempo libero', '120 € di 250 €', '48%'], ['Trasporti', '95 € di 180 €', '53%']]} />}
        {active === 'Investimenti' && <DemoList title="Portafoglio demo" subtitle="Valore complessivo 12.840 €" action="Aggiungi investimento" onAction={lockedAction} items={[['ETF World', '42 quote', '+8,4%'], ['Titoli di Stato', '5.000 € nominali', '+2,1%'], ['Bitcoin', '0,025 BTC', '-1,7%']]} />}
        {active === 'Obiettivi' && <DemoList title="I tuoi obiettivi" subtitle="Trasforma i progetti in traguardi" action="Nuovo obiettivo" onAction={lockedAction} items={[['✈️ Viaggio in Giappone', '2.400 € di 5.000 €', '48%'], ['🚗 Nuova auto', '3.200 € di 18.000 €', '18%'], ['🛟 Fondo emergenza', '6.000 € di 9.000 €', '67%']]} />}
      </main>
    </div>
  </div>
}

function DemoList({ title, subtitle, action, onAction, items }: { title: string; subtitle: string; action: string; onAction: () => void; items: string[][] }) {
  return <div><div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between"><div><h1 className="text-3xl font-semibold">{title}</h1><p className="mt-2 text-slate-400">{subtitle}</p></div><button type="button" onClick={onAction} className="rounded-xl bg-blue-400 px-4 py-3 text-sm font-semibold text-slate-950">{action}</button></div><div className="mt-7 grid gap-4">{items.map(item => <div key={item[0]} className="flex items-center gap-4 rounded-3xl border border-white/[0.08] bg-white/[0.03] p-5"><div className="grid h-12 w-12 place-items-center rounded-2xl bg-blue-400/10 text-blue-300"><WalletCards size={21} /></div><div className="min-w-0 flex-1"><p className="font-semibold">{item[0]}</p><p className="mt-1 text-sm text-slate-500">{item[1]}</p></div><p className="font-semibold">{item[2]}</p></div>)}</div></div>
}

function DemoTransactions({ onAction }: { onAction: () => void }) {
  return <div><div className="flex items-center justify-between"><div><h1 className="text-3xl font-semibold">Movimenti</h1><p className="mt-2 text-slate-400">Entrate e uscite del conto demo</p></div><button type="button" onClick={onAction} className="rounded-xl bg-blue-400 px-4 py-3 text-sm font-semibold text-slate-950">Nuovo movimento</button></div><div className="mt-7 rounded-3xl border border-white/[0.08] bg-white/[0.03] p-4 sm:p-6">{transactions.map(tx => <div key={tx.id} className="flex items-center gap-3 border-b border-white/[0.07] py-4 last:border-0"><div className={`grid h-10 w-10 place-items-center rounded-xl ${tx.kind === 'income' ? 'bg-emerald-400/10 text-emerald-300' : 'bg-rose-400/10 text-rose-300'}`}>{tx.kind === 'income' ? <ArrowDownLeft size={18} /> : <ArrowUpRight size={18} />}</div><div className="min-w-0 flex-1"><p className="font-medium">{tx.title}</p><p className="text-xs text-slate-500">{tx.category} · {tx.date}</p></div><p className={`font-semibold ${tx.kind === 'income' ? 'text-emerald-300' : 'text-rose-300'}`}>{tx.kind === 'income' ? '+' : '-'}{money(tx.amount)}</p></div>)}</div></div>
}

function DemoCalendar({ onAction }: { onAction: () => void }) {
  const days = Array.from({ length: 35 }, (_, i) => i < 3 ? '' : String(i - 2)).slice(0, 35)
  return <div><div className="flex items-center justify-between"><div><h1 className="text-3xl font-semibold">Luglio 2026</h1><p className="mt-2 text-slate-400">Scadenze e movimenti pianificati</p></div><button type="button" onClick={onAction} className="rounded-xl bg-blue-400 px-4 py-3 text-sm font-semibold text-slate-950">Aggiungi evento</button></div><div className="mt-7 rounded-3xl border border-white/[0.08] bg-white/[0.03] p-4 sm:p-6"><div className="grid grid-cols-7 gap-2 text-center text-xs text-slate-500">{['L','M','M','G','V','S','D'].map((d,i) => <div key={`${d}-${i}`} className="py-2">{d}</div>)}{days.map((day, i) => <div key={i} className={`min-h-16 rounded-xl p-2 text-left ${day === '27' ? 'bg-blue-400/15 text-blue-100' : 'bg-white/[0.025]'}`}><span className="text-xs">{day}</span>{day === '1' && <p className="mt-2 truncate text-[10px] text-rose-300">Affitto</p>}{day === '27' && <p className="mt-2 truncate text-[10px] text-emerald-300">Stipendio</p>}</div>)}</div></div></div>
}
