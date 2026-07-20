import { useEffect, useMemo, useState, type ReactNode } from 'react'
import type { User } from '@supabase/supabase-js'
import {
  ArrowDownLeft, ArrowRight, ArrowUpRight, Building2, CalendarDays, CreditCard,
  Landmark, Pencil, Plus, Search, Sparkles, Trash2, TrendingDown, TrendingUp,
  WalletCards, X,
} from 'lucide-react'
import { supabase } from '../lib/supabase'
import type { Account, AccountType, Category, Transaction, TransactionKind } from '../types/finance'
import { Card } from '../components/Card'
import { AppShell } from '../components/layout/AppShell'

const euro = new Intl.NumberFormat('it-IT', { style: 'currency', currency: 'EUR' })
const shortEuro = new Intl.NumberFormat('it-IT', { style: 'currency', currency: 'EUR', maximumFractionDigits: 0 })
const dateFormatter = new Intl.DateTimeFormat('it-IT', { day: '2-digit', month: 'short', year: 'numeric' })
const accountIcons = [Landmark, CreditCard, WalletCards, Building2]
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
  const [active, setActive] = useState('Dashboard')

  const [accountName, setAccountName] = useState('')
  const [accountType, setAccountType] = useState<AccountType>('bank')
  const [openingBalance, setOpeningBalance] = useState('')
  const [draft, setDraft] = useState<TxDraft>(emptyDraft())
  const [editing, setEditing] = useState<TxDraft | null>(null)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')
  const [saving, setSaving] = useState(false)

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
    setAccounts(accountData); setCategories(categoryData); setTransactions((t.data || []) as Transaction[])
    setDraft(current => ({ ...current, account_id: current.account_id || accountData[0]?.id || '' }))
    setError('')
  }

  useEffect(() => { void load() }, [])

  function notify(text: string) { setMessage(text); window.setTimeout(() => setMessage(''), 2600) }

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
      notify(source.id ? 'Movimento aggiornato' : 'Movimento salvato'); await load()
    }
  }

  async function deleteTransaction(id: string) {
    if (!window.confirm('Eliminare definitivamente questo movimento?')) return
    const { error: deleteError } = await supabase.from('transactions').delete().eq('id', id)
    if (deleteError) setError(deleteError.message); else { notify('Movimento eliminato'); await load() }
  }

  const totals = useMemo(() => {
    const income = transactions.filter(t => t.kind === 'income').reduce((s, t) => s + Number(t.amount), 0)
    const expense = transactions.filter(t => t.kind === 'expense').reduce((s, t) => s + Number(t.amount), 0)
    const opening = accounts.reduce((s, a) => s + Number(a.opening_balance), 0)
    return { income, expense, balance: opening + income - expense, savingsRate: income > 0 ? ((income - expense) / income) * 100 : 0 }
  }, [accounts, transactions])

  const accountBalances = useMemo(() => accounts.map(account => ({ ...account, computedBalance: Number(account.opening_balance) + transactions.filter(t => t.account_id === account.id).reduce((sum, t) => sum + (t.kind === 'income' ? Number(t.amount) : -Number(t.amount)), 0) })), [accounts, transactions])
  const accountMap = useMemo(() => Object.fromEntries(accounts.map(a => [a.id, a])), [accounts])
  const categoryMap = useMemo(() => Object.fromEntries(categories.map(c => [c.id, c])), [categories])

  const filteredTransactions = useMemo(() => {
    const normalized = search.trim().toLowerCase()
    const now = new Date(); const weekStart = new Date(now); weekStart.setDate(now.getDate() - 6)
    return transactions.filter(t => {
      const category = t.category_id ? categoryMap[t.category_id] : undefined
      const account = accountMap[t.account_id]
      const matchesSearch = !normalized || [t.description, category?.name, account?.name].some(v => v?.toLowerCase().includes(normalized))
      const date = new Date(`${t.transaction_date}T12:00:00`)
      const matchesPeriod = period === 'all' || (period === 'today' && t.transaction_date === today()) || (period === 'week' && date >= weekStart) || (period === 'month' && date.getMonth() === now.getMonth() && date.getFullYear() === now.getFullYear())
      return matchesSearch && matchesPeriod && (kindFilter === 'all' || t.kind === kindFilter) && (accountFilter === 'all' || t.account_id === accountFilter) && (categoryFilter === 'all' || t.category_id === categoryFilter)
    })
  }, [transactions, search, period, kindFilter, accountFilter, categoryFilter, categoryMap, accountMap])

  const recentSeven = useMemo(() => {
    const points = Array.from({ length: 7 }, (_, index) => { const d = new Date(); d.setDate(d.getDate() - (6 - index)); const key = d.toISOString().slice(0, 10); const value = transactions.filter(t => t.transaction_date === key).reduce((s, t) => s + (t.kind === 'income' ? Number(t.amount) : -Number(t.amount)), 0); return { key, value, label: d.toLocaleDateString('it-IT', { weekday: 'short' }) } })
    const max = Math.max(1, ...points.map(p => Math.abs(p.value)))
    return points.map(p => ({ ...p, height: Math.max(8, Math.round((Math.abs(p.value) / max) * 84)) }))
  }, [transactions])

  const visibleCategories = categories.filter(c => c.kind === draft.kind)

  const transactionPanel = <>
    <Card>
      <div className="flex items-center gap-3">
        <div className="grid h-10 w-10 place-items-center rounded-xl bg-cyan-400/10 text-cyan-300"><ArrowDownLeft size={19} /></div>
        <div><h2 className="font-semibold text-white">Nuovo movimento</h2><p className="text-xs text-slate-500">Entrata o uscita categorizzata</p></div>
      </div>
      <TransactionFields value={draft} accounts={accounts} categories={visibleCategories} onChange={setDraft} />
      <button type="button" disabled={saving} onClick={() => void saveTransaction(draft)} className="primary-button mt-3">Salva movimento</button>
    </Card>
    <Card>
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
        <div><p className="text-sm text-slate-500">Attività</p><h2 className="mt-1 text-xl font-semibold text-white">Movimenti</h2><p className="mt-1 text-xs text-slate-600">{filteredTransactions.length} risultati</p></div>
        <div className="flex items-center gap-2 rounded-xl border border-white/[0.07] bg-white/[0.02] px-3 py-2 text-xs text-slate-500"><Search size={14} /> Ricerca attiva dalla barra superiore</div>
      </div>
      <div className="mt-5 grid gap-2 sm:grid-cols-2 xl:grid-cols-4">
        <select className="filter-field" value={period} onChange={e => setPeriod(e.target.value as FilterPeriod)}><option value="all">Tutte le date</option><option value="today">Oggi</option><option value="week">Ultimi 7 giorni</option><option value="month">Questo mese</option></select>
        <select className="filter-field" value={kindFilter} onChange={e => setKindFilter(e.target.value as 'all' | TransactionKind)}><option value="all">Entrate e uscite</option><option value="income">Solo entrate</option><option value="expense">Solo uscite</option></select>
        <select className="filter-field" value={accountFilter} onChange={e => setAccountFilter(e.target.value)}><option value="all">Tutti i conti</option>{accounts.map(a => <option key={a.id} value={a.id}>{a.name}</option>)}</select>
        <select className="filter-field" value={categoryFilter} onChange={e => setCategoryFilter(e.target.value)}><option value="all">Tutte le categorie</option>{categories.map(c => <option key={c.id} value={c.id}>{c.icon} {c.name}</option>)}</select>
      </div>
      <div className="mt-5 divide-y divide-white/[0.05]">
        {filteredTransactions.length === 0 ? <div className="rounded-xl border border-dashed border-white/[0.09] py-12 text-center text-sm text-slate-500">Nessun movimento corrisponde ai filtri.</div> : filteredTransactions.map(transaction => {
          const income = transaction.kind === 'income'
          const category = transaction.category_id ? categoryMap[transaction.category_id] : undefined
          return <div key={transaction.id} className="group flex items-center gap-3 py-4">
            <div className={`grid h-10 w-10 place-items-center rounded-xl ${income ? 'bg-emerald-400/10 text-emerald-300' : 'bg-rose-400/10 text-rose-300'}`}>{category?.icon || (income ? <ArrowDownLeft size={19} /> : <ArrowUpRight size={19} />)}</div>
            <div className="min-w-0 flex-1"><div className="flex flex-wrap items-center gap-2"><p className="truncate text-sm font-medium text-slate-200">{transaction.description || (income ? 'Entrata' : 'Uscita')}</p>{category && <span className="rounded-full bg-white/[0.035] px-2 py-0.5 text-[10px] text-slate-500">{category.name}</span>}</div><p className="mt-1 text-xs text-slate-600">{accountMap[transaction.account_id]?.name} · {dateFormatter.format(new Date(`${transaction.transaction_date}T12:00:00`))}</p></div>
            <p className={`whitespace-nowrap text-sm font-semibold ${income ? 'text-emerald-300' : 'text-rose-300'}`}>{income ? '+' : '−'} {shortEuro.format(Number(transaction.amount))}</p>
            <div className="flex opacity-100 transition sm:opacity-0 sm:group-hover:opacity-100"><button aria-label="Modifica" className="icon-button" onClick={() => setEditing({ id: transaction.id, account_id: transaction.account_id, kind: transaction.kind, amount: String(transaction.amount), category_id: transaction.category_id || '', description: transaction.description || '', transaction_date: transaction.transaction_date })}><Pencil size={15} /></button><button aria-label="Elimina" className="icon-button text-rose-300" onClick={() => void deleteTransaction(transaction.id)}><Trash2 size={15} /></button></div>
          </div>
        })}
      </div>
    </Card>
  </>

  return <AppShell userEmail={user.email} onSignOut={() => supabase.auth.signOut()} search={search} onSearchChange={setSearch} active={active} onNavigate={setActive}>
    <div className="mx-auto max-w-[1500px]">
      {active === 'Movimenti' ? <>
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div><div className="mb-2 flex items-center gap-2 text-sm text-emerald-300"><CreditCard size={15} />Money engine</div><h1 className="text-3xl font-semibold tracking-tight text-white md:text-4xl">Movimenti</h1><p className="mt-2 text-sm text-slate-500">Cerca, filtra, modifica ed elimina tutte le operazioni.</p></div>
          <div className="flex items-center gap-2 rounded-xl border border-white/[0.07] bg-white/[0.025] px-3 py-2 text-xs text-slate-400"><CalendarDays size={16} />{transactions.length} movimenti totali</div>
        </div>
        <section className="mt-7 grid gap-6 xl:grid-cols-[minmax(320px,.72fr)_minmax(0,1.65fr)]">{transactionPanel}</section>
      </> : <>
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end"><div><div className="mb-2 flex items-center gap-2 text-sm text-emerald-300"><Sparkles size={15} />Money engine</div><h1 className="text-3xl font-semibold tracking-tight text-white md:text-4xl">Buongiorno, Lorenzo</h1><p className="mt-2 text-sm text-slate-500">Conti e movimenti, finalmente sotto controllo.</p></div><div className="flex items-center gap-2 rounded-xl border border-white/[0.07] bg-white/[0.025] px-3 py-2 text-xs text-slate-400"><CalendarDays size={16} />Aggiornato in tempo reale</div></div>

        <section className="mt-7 grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          <MetricCard title="Patrimonio netto" value={euro.format(totals.balance)} subtitle={`${accounts.length} conti attivi`} icon={<WalletCards size={20} />} tone="neutral" />
          <MetricCard title="Entrate totali" value={euro.format(totals.income)} subtitle="Tutti i movimenti" icon={<TrendingUp size={20} />} tone="positive" />
          <MetricCard title="Uscite totali" value={euro.format(totals.expense)} subtitle="Tutti i movimenti" icon={<TrendingDown size={20} />} tone="negative" />
          <MetricCard title="Tasso di risparmio" value={`${totals.savingsRate.toFixed(1)}%`} subtitle={totals.income > 0 ? 'Entrate meno uscite' : 'Aggiungi un’entrata'} icon={<ArrowUpRight size={20} />} tone="accent" />
        </section>

        <section className="mt-6 grid gap-6 xl:grid-cols-[minmax(0,1.5fr)_minmax(320px,0.8fr)]">
          <Card className="min-h-[350px]"><div className="flex items-center justify-between"><div><p className="text-sm text-slate-500">Cash flow</p><h2 className="mt-1 text-xl font-semibold text-white">Ultimi 7 giorni</h2></div><span className="rounded-full border border-white/[0.07] px-3 py-1.5 text-xs text-slate-400">Vista settimanale</span></div><div className="mt-10 flex h-48 items-end gap-3 sm:gap-5">{recentSeven.map(point => <div key={point.key} className="flex min-w-0 flex-1 flex-col items-center gap-3"><div className="flex h-32 w-full items-end justify-center rounded-xl bg-white/[0.018] px-1.5 pb-1.5"><div title={`${point.key}: ${euro.format(point.value)}`} className={`w-full max-w-10 rounded-lg ${point.value >= 0 ? 'bg-gradient-to-t from-emerald-500/55 to-emerald-300' : 'bg-gradient-to-t from-rose-600/55 to-rose-400'}`} style={{ height: `${point.height}px` }} /></div><span className="text-xs capitalize text-slate-600">{point.label}</span></div>)}</div></Card>
          <Card><div className="flex items-center justify-between"><div><p className="text-sm text-slate-500">I tuoi conti</p><h2 className="mt-1 text-xl font-semibold text-white">Liquidità</h2></div><ArrowRight size={18} className="text-slate-500" /></div><div className="mt-5 space-y-3">{accountBalances.map((account, index) => { const Icon = accountIcons[index % accountIcons.length]; return <div key={account.id} className="flex items-center gap-3 rounded-xl border border-white/[0.05] bg-white/[0.018] p-3.5"><div className="grid h-10 w-10 place-items-center rounded-xl bg-white/[0.045] text-emerald-300"><Icon size={20} /></div><div className="min-w-0 flex-1"><p className="truncate text-sm font-medium text-slate-200">{account.name}</p><p className="mt-0.5 text-xs text-slate-600">{accountTypeLabels[account.type]}</p></div><p className="text-sm font-semibold text-white">{euro.format(account.computedBalance)}</p></div> })}{accountBalances.length === 0 && <p className="rounded-xl border border-dashed border-white/[0.09] p-5 text-center text-sm text-slate-500">Crea il primo conto.</p>}</div></Card>
        </section>

        <section className="mt-6 grid gap-6 xl:grid-cols-[minmax(320px,.75fr)_minmax(0,1.6fr)]">
          <div className="space-y-5"><Card><div className="flex items-center gap-3"><div className="grid h-10 w-10 place-items-center rounded-xl bg-emerald-400/10 text-emerald-300"><Plus size={19} /></div><div><h2 className="font-semibold text-white">Nuovo conto</h2><p className="text-xs text-slate-500">Banca, carta o contanti</p></div></div><div className="mt-4 grid gap-3 sm:grid-cols-2"><input className="field sm:col-span-2" placeholder="Nome conto" value={accountName} onChange={e => setAccountName(e.target.value)} /><select className="field" value={accountType} onChange={e => setAccountType(e.target.value as AccountType)}>{Object.entries(accountTypeLabels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select><input className="field" inputMode="decimal" placeholder="Saldo iniziale" value={openingBalance} onChange={e => setOpeningBalance(e.target.value)} /></div><button type="button" disabled={saving} onClick={() => void addAccount()} className="primary-button mt-3">Crea conto</button></Card></div>
          <Card><div className="flex items-center justify-between"><div><p className="text-sm text-slate-500">Attività recente</p><h2 className="mt-1 text-xl font-semibold text-white">Ultimi movimenti</h2></div><button type="button" onClick={() => setActive('Movimenti')} className="text-xs font-medium text-emerald-300 hover:text-emerald-200">Vedi tutti</button></div><div className="mt-5 divide-y divide-white/[0.05]">{transactions.slice(0, 5).map(transaction => { const income = transaction.kind === 'income'; return <div key={transaction.id} className="flex items-center gap-3 py-4"><div className={`grid h-10 w-10 place-items-center rounded-xl ${income ? 'bg-emerald-400/10 text-emerald-300' : 'bg-rose-400/10 text-rose-300'}`}>{income ? <ArrowDownLeft size={19} /> : <ArrowUpRight size={19} />}</div><div className="min-w-0 flex-1"><p className="truncate text-sm font-medium text-slate-200">{transaction.description || (income ? 'Entrata' : 'Uscita')}</p><p className="mt-1 text-xs text-slate-600">{dateFormatter.format(new Date(`${transaction.transaction_date}T12:00:00`))}</p></div><p className={`text-sm font-semibold ${income ? 'text-emerald-300' : 'text-rose-300'}`}>{income ? '+' : '−'} {shortEuro.format(Number(transaction.amount))}</p></div>})}{transactions.length === 0 && <p className="py-10 text-center text-sm text-slate-500">Nessun movimento.</p>}</div></Card>
        </section>
      </>}

      {error && <div className="fixed bottom-5 left-1/2 z-50 -translate-x-1/2 rounded-xl border border-rose-400/20 bg-[#24101a] px-4 py-3 text-sm text-rose-200 shadow-2xl">{error}<button className="ml-3" onClick={() => setError('')}><X size={14} /></button></div>}
      {message && <div className="fixed bottom-5 left-1/2 z-50 -translate-x-1/2 rounded-xl border border-emerald-400/20 bg-[#0b211c] px-4 py-3 text-sm text-emerald-200 shadow-2xl">{message}</div>}
      {editing && <div className="fixed inset-0 z-50 grid place-items-center bg-black/70 p-4"><Card className="w-full max-w-xl"><div className="flex items-center justify-between"><div><p className="text-sm text-slate-500">Modifica</p><h2 className="text-xl font-semibold text-white">Movimento</h2></div><button className="icon-button" onClick={() => setEditing(null)}><X size={18} /></button></div><TransactionFields value={editing} accounts={accounts} categories={categories.filter(c => c.kind === editing.kind)} onChange={setEditing} /><button type="button" disabled={saving} onClick={() => void saveTransaction(editing, true)} className="primary-button mt-3">Salva modifiche</button></Card></div>}
    </div>
  </AppShell>
}

function TransactionFields({ value, accounts, categories, onChange }: { value: TxDraft; accounts: Account[]; categories: Category[]; onChange: (value: TxDraft) => void }) {
  return <div className="mt-4 grid gap-3 sm:grid-cols-2"><select className="field" value={value.account_id} onChange={e => onChange({ ...value, account_id: e.target.value })}><option value="">Seleziona conto</option>{accounts.map(a => <option key={a.id} value={a.id}>{a.name}</option>)}</select><select className="field" value={value.kind} onChange={e => onChange({ ...value, kind: e.target.value as TransactionKind, category_id: '' })}><option value="expense">Uscita</option><option value="income">Entrata</option></select><input className="field" inputMode="decimal" placeholder="Importo" value={value.amount} onChange={e => onChange({ ...value, amount: e.target.value })} /><input className="field" type="date" value={value.transaction_date} onChange={e => onChange({ ...value, transaction_date: e.target.value })} /><select className="field" value={value.category_id} onChange={e => onChange({ ...value, category_id: e.target.value })}><option value="">Senza categoria</option>{categories.map(c => <option key={c.id} value={c.id}>{c.icon} {c.name}</option>)}</select><input className="field" placeholder="Descrizione" value={value.description} onChange={e => onChange({ ...value, description: e.target.value })} /></div>
}

function MetricCard({ title, value, subtitle, icon, tone }: { title: string; value: string; subtitle: string; icon: ReactNode; tone: 'neutral' | 'positive' | 'negative' | 'accent' }) {
  const tones = { neutral: 'text-slate-300 bg-white/[0.035]', positive: 'text-emerald-300 bg-emerald-400/10', negative: 'text-rose-300 bg-rose-400/10', accent: 'text-cyan-300 bg-cyan-400/10' }
  return <Card className="relative overflow-hidden"><div className="relative flex items-start justify-between gap-3"><div><p className="text-sm text-slate-500">{title}</p><p className="mt-3 text-2xl font-semibold tracking-tight text-white 2xl:text-3xl">{value}</p><p className="mt-2 text-xs text-slate-600">{subtitle}</p></div><div className={`grid h-10 w-10 place-items-center rounded-xl ${tones[tone]}`}>{icon}</div></div></Card>
}
