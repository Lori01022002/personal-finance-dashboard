import { useEffect, useMemo, useRef, useState } from 'react'
import type { User } from '@supabase/supabase-js'
import {
  ArrowDownLeft, ArrowUpRight, CalendarDays, ChevronRight, Eye, EyeOff, GripVertical, Landmark, Plus,
  RotateCcw, Search, SlidersHorizontal, Sparkles, TrendingDown, TrendingUp, WalletCards, X,
} from 'lucide-react'
import { supabase } from '../lib/supabase'
import type { Account, AccountType, Category, Transaction, TransactionKind } from '../types/finance'
import { Card } from '../components/Card'
import { AppShell } from '../components/layout/AppShell'
import { FinanceLane } from '../components/FinanceLane'
import { QuickStat } from '../components/QuickStat'
import { TransactionItem } from '../components/TransactionItem'
import { EmptyState } from '../components/EmptyState'

const euro = new Intl.NumberFormat('it-IT', { style: 'currency', currency: 'EUR' })
const shortEuro = new Intl.NumberFormat('it-IT', { style: 'currency', currency: 'EUR', maximumFractionDigits: 0 })
const dateFormatter = new Intl.DateTimeFormat('it-IT', { day: '2-digit', month: 'short', year: 'numeric' })
const today = () => new Date().toISOString().slice(0, 10)

const defaultCategories = [
  ['Stipendio', 'income', '💼', '#34d399'], ['Rimborsi', 'income', '↩️', '#22d3ee'], ['Altro', 'income', '＋', '#a78bfa'],
  ['Spesa', 'expense', '🛒', '#f59e0b'], ['Ristoranti', 'expense', '🍽️', '#fb7185'], ['Trasporti', 'expense', '🚗', '#60a5fa'],
  ['Casa', 'expense', '🏠', '#c084fc'], ['Sport', 'expense', '🏋️', '#2dd4bf'], ['Shopping', 'expense', '🛍️', '#f472b6'],
  ['Salute', 'expense', '❤️', '#ef4444'], ['Viaggi', 'expense', '✈️', '#38bdf8'], ['Altro', 'expense', '•••', '#94a3b8'],
] as const

const accountTypeLabels: Record<AccountType, string> = {
  bank: 'Conto corrente', cash: 'Contanti', debit_card: 'Carta di debito', credit_card: 'Carta di credito', savings: 'Risparmio', investment: 'Investimenti',
}

type FilterPeriod = 'all' | 'month' | 'week' | 'today'

type DashboardWidgetId = 'hero' | 'stats' | 'lanes' | 'insights' | 'accounts' | 'recent'
type DashboardWidgetConfig = { id: DashboardWidgetId; visible: boolean }

const defaultDashboardWidgets: DashboardWidgetConfig[] = [
  { id: 'hero', visible: true },
  { id: 'stats', visible: true },
  { id: 'lanes', visible: true },
  { id: 'insights', visible: true },
  { id: 'accounts', visible: true },
  { id: 'recent', visible: true },
]

const widgetLabels: Record<DashboardWidgetId, { title: string; description: string }> = {
  hero: { title: 'Patrimonio', description: 'Saldo totale e andamento degli ultimi 30 giorni' },
  stats: { title: 'Riepilogo mensile', description: 'Entrate, uscite, risparmio e conti' },
  lanes: { title: 'Corsie', description: 'Distribuzione delle spese per categoria' },
  insights: { title: 'Le tue finanze', description: 'Osservazioni automatiche sul mese corrente' },
  accounts: { title: 'Disponibilità', description: 'Saldo aggiornato dei tuoi conti' },
  recent: { title: 'Attività recente', description: 'Gli ultimi movimenti registrati' },
}
type TxDraft = { id?: string; account_id: string; kind: TransactionKind; amount: string; category_id: string; description: string; transaction_date: string }
const emptyDraft = (): TxDraft => ({ account_id: '', kind: 'expense', amount: '', category_id: '', description: '', transaction_date: today() })

export function DashboardPage({ user }: { user: User }) {
  const [accounts, setAccounts] = useState<Account[]>([])
  const [categories, setCategories] = useState<Category[]>([])
  const [transactions, setTransactions] = useState<Transaction[]>([])
  const [search, setSearch] = useState('')
  const [period, setPeriod] = useState<FilterPeriod>('all')
  const [kindFilter, setKindFilter] = useState<'all' | TransactionKind>('all')
  const [accountFilter, setAccountFilter] = useState('all')
  const [categoryFilter, setCategoryFilter] = useState('all')
  const [active, setActive] = useState('Panoramica')
  const [accountName, setAccountName] = useState('')
  const [accountType, setAccountType] = useState<AccountType>('bank')
  const [openingBalance, setOpeningBalance] = useState('')
  const [draft, setDraft] = useState<TxDraft>(emptyDraft())
  const [editing, setEditing] = useState<TxDraft | null>(null)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')
  const [saving, setSaving] = useState(false)
  const [chartHoverIndex, setChartHoverIndex] = useState<number | null>(null)
  const [isCustomizing, setIsCustomizing] = useState(false)
  const [showWidgetPicker, setShowWidgetPicker] = useState(false)
  const [draggedWidget, setDraggedWidget] = useState<DashboardWidgetId | null>(null)
  const [dashboardWidgets, setDashboardWidgets] = useState<DashboardWidgetConfig[]>(defaultDashboardWidgets)

  async function load() {
    const [a, c, t] = await Promise.all([
      supabase.from('accounts').select('*').eq('is_archived', false).order('created_at'),
      supabase.from('categories').select('*').order('kind').order('name'),
      supabase.from('transactions').select('*').order('transaction_date', { ascending: false }).order('created_at', { ascending: false }).limit(500),
    ])
    if (a.error || c.error || t.error) return setError(a.error?.message || c.error?.message || t.error?.message || 'Errore nel caricamento')
    const accountData = (a.data || []) as Account[]
    let categoryData = (c.data || []) as Category[]
    if (categoryData.length === 0) {
      const rows = defaultCategories.map(([name, kind, icon, color]) => ({ user_id: user.id, name, kind, icon, color, is_system: true }))
      const seeded = await supabase.from('categories').insert(rows).select('*')
      if (!seeded.error) categoryData = seeded.data as Category[]
    }
    setAccounts(accountData)
    setCategories(categoryData)
    setTransactions((t.data || []) as Transaction[])
    setDraft(current => ({ ...current, account_id: current.account_id || accountData[0]?.id || '' }))
    setError('')
  }

  useEffect(() => { void load() }, [])

  useEffect(() => {
    const saved = window.localStorage.getItem(`finance-os-dashboard-${user.id}`)
    if (!saved) return
    try {
      const parsed = JSON.parse(saved) as DashboardWidgetConfig[]
      const validIds = new Set(defaultDashboardWidgets.map(widget => widget.id))
      const valid = parsed.filter(widget => validIds.has(widget.id))
      const missing = defaultDashboardWidgets.filter(widget => !valid.some(savedWidget => savedWidget.id === widget.id))
      setDashboardWidgets([...valid, ...missing])
    } catch {
      window.localStorage.removeItem(`finance-os-dashboard-${user.id}`)
    }
  }, [user.id])

  useEffect(() => {
    window.localStorage.setItem(`finance-os-dashboard-${user.id}`, JSON.stringify(dashboardWidgets))
  }, [dashboardWidgets, user.id])
  function notify(text: string) { setMessage(text); window.setTimeout(() => setMessage(''), 2400) }

  async function addAccount() {
    const opening = Number(openingBalance.replace(',', '.') || 0)
    if (!accountName.trim() || !Number.isFinite(opening)) return setError('Inserisci nome e saldo iniziale validi.')
    setSaving(true)
    const { error: insertError } = await supabase.from('accounts').insert({ user_id: user.id, name: accountName.trim(), type: accountType, opening_balance: opening })
    setSaving(false)
    if (insertError) setError(insertError.message)
    else { setAccountName(''); setOpeningBalance(''); notify('Conto creato'); await load() }
  }

  async function saveTransaction(source: TxDraft, closeEdit = false) {
    const amount = Number(source.amount.replace(',', '.'))
    if (!source.account_id || !Number.isFinite(amount) || amount <= 0 || !source.transaction_date) return setError('Inserisci conto, importo e data validi.')
    setSaving(true)
    const payload = { account_id: source.account_id, kind: source.kind, amount, category_id: source.category_id || null, description: source.description.trim() || null, transaction_date: source.transaction_date }
    const result = source.id
      ? await supabase.from('transactions').update(payload).eq('id', source.id)
      : await supabase.from('transactions').insert({ ...payload, user_id: user.id })
    setSaving(false)
    if (result.error) setError(result.error.message)
    else {
      if (closeEdit) setEditing(null); else setDraft({ ...emptyDraft(), account_id: accounts[0]?.id || '' })
      notify(source.id ? 'Movimento aggiornato' : 'Movimento salvato')
      await load()
    }
  }

  async function deleteTransaction(id: string) {
    if (!window.confirm('Eliminare definitivamente questo movimento?')) return
    const { error: deleteError } = await supabase.from('transactions').delete().eq('id', id)
    if (deleteError) setError(deleteError.message); else { notify('Movimento eliminato'); await load() }
  }

  const accountMap = useMemo(() => Object.fromEntries(accounts.map(a => [a.id, a])), [accounts])
  const categoryMap = useMemo(() => Object.fromEntries(categories.map(c => [c.id, c])), [categories])
  const currentMonth = new Date().toISOString().slice(0, 7)
  const monthTransactions = useMemo(() => transactions.filter(t => t.transaction_date.startsWith(currentMonth)), [transactions, currentMonth])

  const totals = useMemo(() => {
    const income = monthTransactions.filter(t => t.kind === 'income').reduce((s, t) => s + Number(t.amount), 0)
    const expense = monthTransactions.filter(t => t.kind === 'expense').reduce((s, t) => s + Number(t.amount), 0)
    const allIncome = transactions.filter(t => t.kind === 'income').reduce((s, t) => s + Number(t.amount), 0)
    const allExpense = transactions.filter(t => t.kind === 'expense').reduce((s, t) => s + Number(t.amount), 0)
    const opening = accounts.reduce((s, a) => s + Number(a.opening_balance), 0)
    return { income, expense, balance: opening + allIncome - allExpense, savings: income - expense, savingsRate: income > 0 ? ((income - expense) / income) * 100 : 0 }
  }, [accounts, transactions, monthTransactions])

  const accountBalances = useMemo(() => accounts.map(account => ({
    ...account,
    computedBalance: Number(account.opening_balance) + transactions.filter(t => t.account_id === account.id).reduce((sum, t) => sum + (t.kind === 'income' ? Number(t.amount) : -Number(t.amount)), 0),
  })), [accounts, transactions])

  const expenseLanes = useMemo(() => {
    const rows = new Map<string, { name: string; icon: string; amount: number }>()
    for (const t of monthTransactions.filter(t => t.kind === 'expense')) {
      const category = t.category_id ? categoryMap[t.category_id] : undefined
      const key = category?.id || 'uncategorized'
      const current = rows.get(key) || { name: category?.name || 'Senza categoria', icon: category?.icon || '•', amount: 0 }
      current.amount += Number(t.amount)
      rows.set(key, current)
    }
    const sorted = [...rows.values()].sort((a, b) => b.amount - a.amount)
    const max = sorted[0]?.amount || 1
    return sorted.slice(0, 5).map(row => ({ ...row, share: (row.amount / Math.max(totals.expense, 1)) * 100, width: (row.amount / max) * 100 }))
  }, [monthTransactions, categoryMap, totals.expense])

  const filteredTransactions = useMemo(() => {
    const normalized = search.trim().toLowerCase()
    const now = new Date(); const weekStart = new Date(now); weekStart.setDate(now.getDate() - 6)
    return transactions.filter(t => {
      const category = t.category_id ? categoryMap[t.category_id] : undefined
      const account = accountMap[t.account_id]
      const matchesSearch = !normalized || [t.description, category?.name, account?.name].some(v => v?.toLowerCase().includes(normalized))
      const date = new Date(`${t.transaction_date}T12:00:00`)
      const matchesPeriod = period === 'all' || (period === 'today' && t.transaction_date === today()) || (period === 'week' && date >= weekStart) || (period === 'month' && t.transaction_date.startsWith(currentMonth))
      return matchesSearch && matchesPeriod && (kindFilter === 'all' || t.kind === kindFilter) && (accountFilter === 'all' || t.account_id === accountFilter) && (categoryFilter === 'all' || (categoryFilter === 'uncategorized' ? !t.category_id : t.category_id === categoryFilter))
    })
  }, [transactions, search, period, kindFilter, accountFilter, categoryFilter, categoryMap, accountMap, currentMonth])

  const trend = useMemo(() => {
    const days = 30
    const opening = totals.balance - transactions.reduce((sum, t) => sum + (t.kind === 'income' ? Number(t.amount) : -Number(t.amount)), 0)
    let running = opening
    const byDate = new Map<string, number>()
    for (const t of [...transactions].sort((a, b) => a.transaction_date.localeCompare(b.transaction_date))) {
      running += t.kind === 'income' ? Number(t.amount) : -Number(t.amount)
      byDate.set(t.transaction_date, running)
    }
    let last = opening
    const points = Array.from({ length: days }, (_, index) => {
      const d = new Date(); d.setDate(d.getDate() - (days - 1 - index)); const key = d.toISOString().slice(0, 10)
      if (byDate.has(key)) last = byDate.get(key)!
      return { key, value: last }
    })
    const values = points.map(p => p.value); const min = Math.min(...values); const max = Math.max(...values); const range = Math.max(1, max - min)
    return points.map((p, i) => ({
      ...p,
      x: (i / (days - 1)) * 100,
      y: 86 - ((p.value - min) / range) * 68,
    }))
  }, [transactions, totals.balance])

  const trendPath = trend.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x} ${p.y}`).join(' ')
  const visibleCategories = categories.filter(c => c.kind === draft.kind)
  const greeting = new Date().getHours() < 13 ? 'Buongiorno' : new Date().getHours() < 19 ? 'Buon pomeriggio' : 'Buonasera'

  function toggleWidget(id: DashboardWidgetId) {
    setDashboardWidgets(current => current.map(widget => widget.id === id ? { ...widget, visible: !widget.visible } : widget))
  }

  function moveWidget(targetId: DashboardWidgetId) {
    if (!draggedWidget || draggedWidget === targetId) return
    setDashboardWidgets(current => {
      const next = [...current]
      const from = next.findIndex(widget => widget.id === draggedWidget)
      const to = next.findIndex(widget => widget.id === targetId)
      const [moved] = next.splice(from, 1)
      next.splice(to, 0, moved)
      return next
    })
    setDraggedWidget(null)
  }

  function resetDashboard() {
    setDashboardWidgets(defaultDashboardWidgets)
    notify('Layout predefinito ripristinato')
  }

  return <AppShell userEmail={user.email} onSignOut={() => supabase.auth.signOut()} search={search} onSearchChange={setSearch} active={active} onNavigate={setActive}>
    <div className="mx-auto max-w-[1480px] animate-page-enter">
      {error && <div className="mb-5 flex items-center justify-between rounded-2xl border border-rose-400/20 bg-rose-400/10 px-4 py-3 text-sm text-rose-200"><span>{error}</span><button onClick={() => setError('')}><X size={17} /></button></div>}
      {message && <div className="fixed bottom-6 right-6 z-[80] rounded-2xl border border-blue-300/20 bg-[#111b30] px-4 py-3 text-sm text-blue-100 shadow-2xl">{message}</div>}

      {active === 'Panoramica' ? <>
        <div className="mb-7 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <p className="mb-2 flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.18em] text-blue-300"><Sparkles size={14} />Finance OS v0.6.0</p>
            <h1 className="text-3xl font-semibold tracking-[-0.045em] text-white md:text-4xl">{greeting}, Lorenzo</h1>
            <p className="mt-2 text-sm text-slate-500">Una lettura semplice della tua situazione finanziaria.</p>
          </div>
          <div className="flex items-center gap-2 rounded-2xl border border-white/[0.065] bg-white/[0.025] px-3.5 py-2.5 text-xs text-slate-400"><CalendarDays size={15} />{new Date().toLocaleDateString('it-IT', { month: 'long', year: 'numeric' })}</div>
        </div>

        <div className="mb-5 flex flex-wrap items-center justify-end gap-2">
          {isCustomizing && <button onClick={resetDashboard} className="dashboard-customize-button"><RotateCcw size={15} /> Ripristina</button>}
          {isCustomizing && <button onClick={() => setShowWidgetPicker(true)} className="dashboard-customize-button"><Plus size={15} /> Aggiungi widget</button>}
          <button onClick={() => setIsCustomizing(value => !value)} className={`dashboard-customize-button ${isCustomizing ? 'is-active' : ''}`}><SlidersHorizontal size={15} /> {isCustomizing ? 'Fine' : 'Personalizza'}</button>
        </div>

        <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
          {dashboardWidgets.filter(widget => widget.visible).map(widget => <DashboardWidgetFrame
            key={widget.id}
            id={widget.id}
            customizing={isCustomizing}
            onHide={() => toggleWidget(widget.id)}
            onDragStart={() => setDraggedWidget(widget.id)}
            onDrop={() => moveWidget(widget.id)}
          >
            {widget.id === 'hero' && <section className="hero-panel relative isolate overflow-hidden [clip-path:inset(0_round_30px)] rounded-[30px] border border-blue-300/[0.12] p-5 shadow-[0_30px_100px_rgba(0,0,0,0.23)] sm:p-7 lg:p-8">
              <div className="pointer-events-none absolute right-0 top-0 h-56 w-56 -translate-y-1/3 translate-x-1/3 rounded-full bg-blue-500/[0.08] blur-3xl" />
              <div className="relative grid gap-7 lg:grid-cols-[0.78fr_1.22fr] lg:items-end">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-500">Patrimonio</p>
                  <AnimatedCurrency value={totals.balance} className="mt-3 block text-4xl font-semibold tracking-[-0.055em] text-white sm:text-5xl xl:text-6xl" />
                  <div className="mt-4 inline-flex items-center gap-2 rounded-full border border-white/[0.065] bg-white/[0.035] px-3 py-1.5 text-xs text-slate-300">
                    {totals.savings >= 0 ? <TrendingUp size={14} className="text-emerald-300" /> : <TrendingDown size={14} className="text-rose-300" />}
                    {totals.savings >= 0 ? `${shortEuro.format(totals.savings)} risparmiati questo mese` : `${shortEuro.format(Math.abs(totals.savings))} oltre le entrate`}
                  </div>
                  <p className="mt-5 max-w-sm text-sm leading-6 text-slate-500">Il patrimonio comprende il saldo iniziale dei conti e tutti i movimenti registrati.</p>
                </div>
                <div className="chart-panel relative min-h-[220px] rounded-[24px] border border-white/[0.05] bg-black/10 p-4 sm:p-5">
                  <div className="mb-4 flex items-center justify-between"><div><p className="text-xs font-medium text-slate-500">Andamento</p><p className="mt-1 text-sm font-semibold text-slate-200">Ultimi 30 giorni</p></div><span className="rounded-full bg-blue-400/10 px-2.5 py-1 text-[11px] font-medium text-blue-300">30G</span></div>
                  <div className="relative cursor-crosshair" onMouseLeave={() => setChartHoverIndex(null)} onMouseMove={event => { const rect = event.currentTarget.getBoundingClientRect(); const ratio = Math.max(0, Math.min(1, (event.clientX - rect.left) / rect.width)); setChartHoverIndex(Math.round(ratio * (trend.length - 1))) }}>
                    <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="h-[145px] w-full overflow-visible" aria-label="Andamento del patrimonio">
                      <defs><linearGradient id="area" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#60a5fa" stopOpacity="0.30" /><stop offset="100%" stopColor="#60a5fa" stopOpacity="0" /></linearGradient></defs>
                      {[25, 50, 75].map(y => <line key={y} x1="0" x2="100" y1={y} y2={y} stroke="rgba(255,255,255,.055)" strokeWidth="0.5" />)}
                      <path d={`${trendPath} L 100 100 L 0 100 Z`} fill="url(#area)" /><path d={trendPath} fill="none" stroke="#60a5fa" strokeWidth="1.9" vectorEffect="non-scaling-stroke" strokeLinecap="round" strokeLinejoin="round" className="trend-line" />
                      {chartHoverIndex !== null && trend[chartHoverIndex] && <><line x1={trend[chartHoverIndex].x} x2={trend[chartHoverIndex].x} y1="9" y2="90" stroke="rgba(147,197,253,.38)" strokeWidth="0.7" strokeDasharray="2 2" /><circle cx={trend[chartHoverIndex].x} cy={trend[chartHoverIndex].y} r="2.2" fill="#bfdbfe" stroke="#2563eb" strokeWidth="1" vectorEffect="non-scaling-stroke" /></>}
                    </svg>
                    {chartHoverIndex !== null && trend[chartHoverIndex] && <div className="chart-tooltip" style={{ left: `${trend[chartHoverIndex].x}%` }}><p className="text-[10px] font-medium uppercase tracking-[0.12em] text-slate-500">{new Date(`${trend[chartHoverIndex].key}T12:00:00`).toLocaleDateString('it-IT', { day: '2-digit', month: 'short' })}</p><p className="mt-1 text-sm font-semibold text-white">{euro.format(trend[chartHoverIndex].value)}</p></div>}
                  </div>
                  <div className="mt-1 flex justify-between text-[10px] uppercase tracking-[0.12em] text-slate-700"><span>30 giorni fa</span><span>Oggi</span></div>
                </div>
              </div>
            </section>}

            {widget.id === 'stats' && <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
              <QuickStat label="Entrate" value={shortEuro.format(totals.income)} note="Nel mese corrente" icon={<ArrowDownLeft size={18} />} tone="positive" />
              <QuickStat label="Uscite" value={shortEuro.format(totals.expense)} note="Nel mese corrente" icon={<ArrowUpRight size={18} />} tone="negative" />
              <QuickStat label="Risparmio" value={shortEuro.format(totals.savings)} note={`${Math.round(totals.savingsRate)}% delle entrate`} icon={<TrendingUp size={18} />} tone={totals.savings >= 0 ? 'positive' : 'negative'} />
              <QuickStat label="Conti" value={String(accounts.length)} note="Disponibilità collegate" icon={<WalletCards size={18} />} tone="accent" />
            </div>}

            {widget.id === 'lanes' && <Card className="h-full rounded-[28px] p-5 sm:p-6"><div className="mb-5 flex items-center justify-between"><div><p className="section-kicker">Le corsie</p><h2 className="mt-1 text-xl font-semibold tracking-tight text-white">Spese per categoria</h2></div><button onClick={() => setActive('Movimenti')} className="flex items-center gap-1 text-xs font-medium text-blue-300 transition hover:text-blue-200">Tutti i movimenti <ChevronRight size={15} /></button></div><div className="space-y-3">{expenseLanes.length ? expenseLanes.map(lane => <FinanceLane key={lane.name} label={lane.name} icon={lane.icon} amount={shortEuro.format(lane.amount)} share={lane.width} detail={`${lane.share.toFixed(0)}% delle uscite del mese`} onClick={() => { const category = categories.find(c => c.name === lane.name); setCategoryFilter(category?.id || 'uncategorized'); setActive('Movimenti') }} />) : <EmptyState title="Nessuna uscita questo mese" description="Registra il primo movimento per vedere come si distribuiscono le spese nelle Corsie." />}</div></Card>}

            {widget.id === 'insights' && <Card className="h-full rounded-[28px] p-5 sm:p-6"><p className="section-kicker">Le tue finanze</p><h2 className="mt-1 text-xl font-semibold tracking-tight text-white">In sintesi</h2><div className="mt-5 space-y-3"><Insight positive={totals.savings >= 0} text={totals.income === 0 ? 'Non risultano ancora entrate nel mese corrente.' : totals.savings >= 0 ? `Hai mantenuto ${shortEuro.format(totals.savings)} delle entrate di questo mese.` : `Le uscite superano le entrate di ${shortEuro.format(Math.abs(totals.savings))}.`} /><Insight positive={accounts.length > 0} text={accounts.length > 0 ? `Hai ${accounts.length} ${accounts.length === 1 ? 'conto collegato' : 'conti collegati'} alla panoramica.` : 'Aggiungi un conto per iniziare a calcolare il patrimonio.'} /><Insight positive={totals.savingsRate >= 20} text={totals.income > 0 ? `Il tasso di risparmio del mese è ${Math.round(totals.savingsRate)}%.` : 'Il tasso di risparmio apparirà dopo la prima entrata.'} /></div></Card>}

            {widget.id === 'accounts' && <Card className="h-full rounded-[28px] p-5 sm:p-6"><div className="mb-4 flex items-center justify-between"><div><p className="section-kicker">Conti</p><h2 className="mt-1 text-xl font-semibold tracking-tight text-white">Disponibilità</h2></div><Landmark size={18} className="text-slate-600" /></div><div className="space-y-2">{accountBalances.slice(0, 4).map(a => <div key={a.id} className="flex items-center justify-between rounded-2xl bg-white/[0.025] px-3.5 py-3"><div><p className="text-sm font-medium text-slate-200">{a.name}</p><p className="mt-0.5 text-[11px] text-slate-600">{accountTypeLabels[a.type]}</p></div><p className="text-sm font-semibold text-white">{shortEuro.format(a.computedBalance)}</p></div>)}{!accountBalances.length && <p className="py-4 text-center text-xs text-slate-600">Nessun conto disponibile.</p>}</div></Card>}

            {widget.id === 'recent' && <Card className="rounded-[28px] p-5 sm:p-6"><div className="mb-4 flex items-center justify-between"><div><p className="section-kicker">Attività recente</p><h2 className="mt-1 text-xl font-semibold tracking-tight text-white">Ultimi movimenti</h2></div><button onClick={() => setActive('Movimenti')} className="flex items-center gap-1 text-xs font-medium text-blue-300">Mostra tutti <ChevronRight size={15} /></button></div><div className="divide-y divide-white/[0.045]">{transactions.slice(0, 6).map(t => { const category = t.category_id ? categoryMap[t.category_id] : undefined; return <TransactionItem key={t.id} icon={category?.icon || (t.kind === 'income' ? '↓' : '↑')} title={t.description || category?.name || 'Movimento'} category={category?.name || 'Senza categoria'} account={accountMap[t.account_id]?.name || 'Conto'} date={dateFormatter.format(new Date(`${t.transaction_date}T12:00:00`))} amount={euro.format(Number(t.amount))} kind={t.kind} onEdit={() => setEditing({ id: t.id, account_id: t.account_id, kind: t.kind, amount: String(t.amount), category_id: t.category_id || '', description: t.description || '', transaction_date: t.transaction_date })} onDelete={() => void deleteTransaction(t.id)} /> })}{!transactions.length && <EmptyState title="Benvenuto in Finance OS" description="Aggiungi un conto e registra il primo movimento. Bastano pochi secondi per iniziare." />}</div></Card>}
          </DashboardWidgetFrame>)}
        </div>

        {!dashboardWidgets.some(widget => widget.visible) && <Card className="rounded-[28px] p-10 text-center"><EyeOff className="mx-auto text-slate-600" size={28} /><h2 className="mt-4 text-lg font-semibold text-white">Dashboard vuota</h2><p className="mt-2 text-sm text-slate-500">Aggiungi almeno un widget per ricostruire la tua panoramica.</p><button onClick={() => setShowWidgetPicker(true)} className="primary-button mt-5">Scegli i widget</button></Card>}

        {showWidgetPicker && <div className="fixed inset-0 z-[75] grid place-items-center bg-black/70 p-4 backdrop-blur-sm"><Card className="w-full max-w-xl rounded-[28px] p-5 sm:p-6"><div className="flex items-center justify-between"><div><p className="section-kicker">Personalizza</p><h2 className="mt-1 text-xl font-semibold text-white">Scegli i widget</h2></div><button className="icon-button" onClick={() => setShowWidgetPicker(false)}><X size={20} /></button></div><p className="mt-2 text-sm text-slate-500">Mostra solo le informazioni che vuoi trovare nella Panoramica.</p><div className="mt-5 space-y-2">{dashboardWidgets.map(widget => <button key={widget.id} onClick={() => toggleWidget(widget.id)} className="flex w-full items-center justify-between rounded-2xl border border-white/[0.055] bg-white/[0.025] px-4 py-3.5 text-left transition hover:bg-white/[0.045]"><div><p className="text-sm font-medium text-slate-200">{widgetLabels[widget.id].title}</p><p className="mt-1 text-xs text-slate-600">{widgetLabels[widget.id].description}</p></div>{widget.visible ? <Eye size={18} className="text-blue-300" /> : <EyeOff size={18} className="text-slate-600" />}</button>)}</div><button onClick={() => setShowWidgetPicker(false)} className="primary-button mt-5 w-full">Salva dashboard</button></Card></div>}
      </> : <MovementsView search={search} setSearch={setSearch} transactions={filteredTransactions} accounts={accounts} categories={categories} accountMap={accountMap} categoryMap={categoryMap} period={period} setPeriod={setPeriod} kindFilter={kindFilter} setKindFilter={setKindFilter} accountFilter={accountFilter} setAccountFilter={setAccountFilter} categoryFilter={categoryFilter} setCategoryFilter={setCategoryFilter} accountName={accountName} setAccountName={setAccountName} accountType={accountType} setAccountType={setAccountType} openingBalance={openingBalance} setOpeningBalance={setOpeningBalance} addAccount={addAccount} draft={draft} setDraft={setDraft} saveTransaction={saveTransaction} saving={saving} setEditing={setEditing} deleteTransaction={deleteTransaction} />}

      {editing && <div className="fixed inset-0 z-[70] grid place-items-center bg-black/70 p-4 backdrop-blur-sm"><Card className="w-full max-w-2xl rounded-[28px]"><div className="flex items-center justify-between"><div><p className="section-kicker">Modifica</p><h2 className="mt-1 text-xl font-semibold text-white">Movimento</h2></div><button className="icon-button" onClick={() => setEditing(null)}><X size={20} /></button></div><TransactionFields value={editing} accounts={accounts} categories={categories.filter(c => c.kind === editing.kind)} onChange={setEditing} /><button disabled={saving} onClick={() => void saveTransaction(editing, true)} className="primary-button mt-4">Salva modifiche</button></Card></div>}
    </div>
  </AppShell>
}

function DashboardWidgetFrame({ id, customizing, onHide, onDragStart, onDrop, children }: { id: DashboardWidgetId; customizing: boolean; onHide: () => void; onDragStart: () => void; onDrop: () => void; children: React.ReactNode }) {
  const spans: Record<DashboardWidgetId, string> = { hero: 'xl:col-span-12', stats: 'xl:col-span-12', lanes: 'xl:col-span-7', insights: 'xl:col-span-5', accounts: 'xl:col-span-5', recent: 'xl:col-span-12' }
  return <div draggable={customizing} onDragStart={onDragStart} onDragOver={event => { if (customizing) event.preventDefault() }} onDrop={onDrop} className={`relative ${spans[id]} ${customizing ? 'dashboard-widget-editing' : ''}`}>
    {customizing && <div className="dashboard-widget-toolbar"><span className="flex items-center gap-1.5"><GripVertical size={15} /> Trascina</span><button onClick={onHide} title="Nascondi widget"><EyeOff size={15} /></button></div>}
    {children}
  </div>
}

function AnimatedCurrency({ value, className = '' }: { value: number; className?: string }) {
  const [displayValue, setDisplayValue] = useState(value)
  const previousValue = useRef(value)

  useEffect(() => {
    const start = previousValue.current
    const difference = value - start
    const duration = 700
    const startedAt = performance.now()
    let frame = 0

    const animate = (now: number) => {
      const progress = Math.min(1, (now - startedAt) / duration)
      const eased = 1 - Math.pow(1 - progress, 3)
      setDisplayValue(start + difference * eased)
      if (progress < 1) frame = requestAnimationFrame(animate)
      else previousValue.current = value
    }

    frame = requestAnimationFrame(animate)
    return () => cancelAnimationFrame(frame)
  }, [value])

  return <span className={className}>{euro.format(displayValue)}</span>
}

function Insight({ positive, text }: { positive: boolean; text: string }) {
  return <div className="flex gap-3 rounded-2xl border border-white/[0.05] bg-white/[0.022] p-3.5"><div className={`mt-0.5 h-2 w-2 shrink-0 rounded-full ${positive ? 'bg-emerald-300' : 'bg-amber-300'}`} /><p className="text-sm leading-6 text-slate-400">{text}</p></div>
}

function MovementsView(props: any) {
  const { transactions, accounts, categories, accountMap, categoryMap, period, setPeriod, kindFilter, setKindFilter, accountFilter, setAccountFilter, categoryFilter, setCategoryFilter, accountName, setAccountName, accountType, setAccountType, openingBalance, setOpeningBalance, addAccount, draft, setDraft, saveTransaction, saving, setEditing, deleteTransaction } = props
  return <>
    <div className="mb-6"><p className="section-kicker">Gestione</p><h1 className="mt-1 text-3xl font-semibold tracking-[-0.04em] text-white">Movimenti</h1><p className="mt-2 text-sm text-slate-500">Cerca, filtra, modifica e registra entrate e uscite.</p></div>
    <div className="grid gap-5 xl:grid-cols-[1fr_380px]">
      <Card className="rounded-[28px] p-5 sm:p-6">
        <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
          <select className="filter-field" value={period} onChange={e => setPeriod(e.target.value)}><option value="all">Ogni periodo</option><option value="month">Questo mese</option><option value="week">Ultimi 7 giorni</option><option value="today">Oggi</option></select>
          <select className="filter-field" value={kindFilter} onChange={e => setKindFilter(e.target.value)}><option value="all">Entrate e uscite</option><option value="income">Entrate</option><option value="expense">Uscite</option></select>
          <select className="filter-field" value={accountFilter} onChange={e => setAccountFilter(e.target.value)}><option value="all">Tutti i conti</option>{accounts.map((a: Account) => <option key={a.id} value={a.id}>{a.name}</option>)}</select>
          <select className="filter-field" value={categoryFilter} onChange={e => setCategoryFilter(e.target.value)}><option value="all">Tutte le categorie</option><option value="uncategorized">• Senza categoria</option>{categories.map((c: Category) => <option key={c.id} value={c.id}>{c.icon} {c.name}</option>)}</select>
        </div>
        <div className="mt-5 divide-y divide-white/[0.045]">
          {transactions.map((t: Transaction) => { const category = t.category_id ? categoryMap[t.category_id] : undefined; return <TransactionItem key={t.id} icon={category?.icon || (t.kind === 'income' ? '↓' : '↑')} title={t.description || category?.name || 'Movimento'} category={category?.name || 'Senza categoria'} account={accountMap[t.account_id]?.name || 'Conto'} date={dateFormatter.format(new Date(`${t.transaction_date}T12:00:00`))} amount={euro.format(Number(t.amount))} kind={t.kind} onEdit={() => setEditing({ id: t.id, account_id: t.account_id, kind: t.kind, amount: String(t.amount), category_id: t.category_id || '', description: t.description || '', transaction_date: t.transaction_date })} onDelete={() => void deleteTransaction(t.id)} /> })}
          {!transactions.length && <EmptyState title="Nessun movimento trovato" description="Prova a cambiare i filtri oppure registra un nuovo movimento dal pannello a destra." />}
        </div>
      </Card>
      <div className="space-y-5">
        <Card className="rounded-[28px]"><div className="flex items-center gap-2"><Plus size={18} className="text-blue-300" /><h2 className="font-semibold text-white">Nuovo movimento</h2></div><TransactionFields value={draft} accounts={accounts} categories={categories.filter((c: Category) => c.kind === draft.kind)} onChange={setDraft} /><button disabled={saving} onClick={() => void saveTransaction(draft)} className="primary-button mt-4">Registra movimento</button></Card>
        <Card className="rounded-[28px]"><div className="flex items-center gap-2"><Landmark size={18} className="text-blue-300" /><h2 className="font-semibold text-white">Aggiungi conto</h2></div><div className="mt-4 space-y-3"><input className="field" placeholder="Nome del conto" value={accountName} onChange={e => setAccountName(e.target.value)} /><select className="field" value={accountType} onChange={e => setAccountType(e.target.value)}>{Object.entries(accountTypeLabels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select><input className="field" inputMode="decimal" placeholder="Saldo iniziale" value={openingBalance} onChange={e => setOpeningBalance(e.target.value)} /></div><button disabled={saving} onClick={() => void addAccount()} className="secondary-button mt-4">Crea conto</button></Card>
      </div>
    </div>
  </>
}

function TransactionFields({ value, accounts, categories, onChange }: { value: TxDraft; accounts: Account[]; categories: Category[]; onChange: (value: TxDraft) => void }) {
  return <div className="mt-4 grid gap-3 sm:grid-cols-2"><select className="field" value={value.account_id} onChange={e => onChange({ ...value, account_id: e.target.value })}><option value="">Seleziona conto</option>{accounts.map(a => <option key={a.id} value={a.id}>{a.name}</option>)}</select><select className="field" value={value.kind} onChange={e => onChange({ ...value, kind: e.target.value as TransactionKind, category_id: '' })}><option value="expense">Uscita</option><option value="income">Entrata</option></select><input className="field" inputMode="decimal" placeholder="Importo" value={value.amount} onChange={e => onChange({ ...value, amount: e.target.value })} /><input className="field" type="date" value={value.transaction_date} onChange={e => onChange({ ...value, transaction_date: e.target.value })} /><select className="field" value={value.category_id} onChange={e => onChange({ ...value, category_id: e.target.value })}><option value="">Senza categoria</option>{categories.map(c => <option key={c.id} value={c.id}>{c.icon} {c.name}</option>)}</select><input className="field" placeholder="Descrizione" value={value.description} onChange={e => onChange({ ...value, description: e.target.value })} /></div>
}
