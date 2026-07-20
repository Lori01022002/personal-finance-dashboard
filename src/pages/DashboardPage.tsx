import { useEffect, useMemo, useState, type ReactNode } from 'react'
import type { User } from '@supabase/supabase-js'
import {
  ArrowDownLeft,
  ArrowRight,
  ArrowUpRight,
  Building2,
  CalendarDays,
  CreditCard,
  Landmark,
  Plus,
  Sparkles,
  TrendingDown,
  TrendingUp,
  WalletCards,
} from 'lucide-react'
import { supabase } from '../lib/supabase'
import type { Account, Transaction } from '../types/finance'
import { Card } from '../components/Card'
import { AppShell } from '../components/layout/AppShell'

const euro = new Intl.NumberFormat('it-IT', { style: 'currency', currency: 'EUR' })
const shortEuro = new Intl.NumberFormat('it-IT', { style: 'currency', currency: 'EUR', maximumFractionDigits: 0 })
const dateFormatter = new Intl.DateTimeFormat('it-IT', { day: '2-digit', month: 'short', year: 'numeric' })

const accountIcons = [Landmark, CreditCard, WalletCards, Building2]

export function DashboardPage({ user }: { user: User }) {
  const [accounts, setAccounts] = useState<Account[]>([])
  const [transactions, setTransactions] = useState<Transaction[]>([])
  const [accountName, setAccountName] = useState('')
  const [txAccount, setTxAccount] = useState('')
  const [txKind, setTxKind] = useState<'income' | 'expense'>('expense')
  const [txAmount, setTxAmount] = useState('')
  const [txDescription, setTxDescription] = useState('')
  const [txDate, setTxDate] = useState(new Date().toISOString().slice(0, 10))
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  async function load() {
    const [a, t] = await Promise.all([
      supabase.from('accounts').select('*').order('created_at'),
      supabase.from('transactions').select('*').order('transaction_date', { ascending: false }).order('created_at', { ascending: false }).limit(100),
    ])
    if (a.error || t.error) setError(a.error?.message || t.error?.message || 'Errore nel caricamento')
    else {
      setAccounts((a.data || []) as Account[])
      setTransactions((t.data || []) as Transaction[])
      if (!txAccount && a.data?.[0]?.id) setTxAccount(a.data[0].id)
    }
  }

  useEffect(() => { void load() }, [])

  async function addAccount() {
    if (!accountName.trim()) return setError('Inserisci il nome del conto.')
    setSaving(true)
    const { error } = await supabase.from('accounts').insert({
      user_id: user.id,
      name: accountName.trim(),
      type: 'bank',
      opening_balance: 0,
    })
    setSaving(false)
    if (error) setError(error.message)
    else {
      setAccountName('')
      setError('')
      await load()
    }
  }

  async function addTransaction() {
    const amount = Number(txAmount.replace(',', '.'))
    if (!txAccount || !Number.isFinite(amount) || amount <= 0) return setError('Inserisci conto e importo validi.')
    setSaving(true)
    const { error } = await supabase.from('transactions').insert({
      user_id: user.id,
      account_id: txAccount,
      kind: txKind,
      amount,
      description: txDescription.trim() || null,
      transaction_date: txDate,
    })
    setSaving(false)
    if (error) setError(error.message)
    else {
      setTxAmount('')
      setTxDescription('')
      setError('')
      await load()
    }
  }

  const totals = useMemo(() => {
    const income = transactions.filter(t => t.kind === 'income').reduce((sum, t) => sum + Number(t.amount), 0)
    const expense = transactions.filter(t => t.kind === 'expense').reduce((sum, t) => sum + Number(t.amount), 0)
    const opening = accounts.reduce((sum, a) => sum + Number(a.opening_balance), 0)
    const balance = opening + income - expense
    const savingsRate = income > 0 ? ((income - expense) / income) * 100 : 0
    return { income, expense, balance, savingsRate }
  }, [accounts, transactions])

  const accountBalances = useMemo(() => accounts.map(account => {
    const accountTransactions = transactions.filter(t => t.account_id === account.id)
    const movementBalance = accountTransactions.reduce((sum, t) => sum + (t.kind === 'income' ? Number(t.amount) : -Number(t.amount)), 0)
    return { ...account, computedBalance: Number(account.opening_balance) + movementBalance }
  }), [accounts, transactions])

  const recentSeven = useMemo(() => {
    const points = Array.from({ length: 7 }, (_, index) => {
      const date = new Date()
      date.setDate(date.getDate() - (6 - index))
      const key = date.toISOString().slice(0, 10)
      const value = transactions.filter(t => t.transaction_date === key).reduce((sum, t) => sum + (t.kind === 'income' ? Number(t.amount) : -Number(t.amount)), 0)
      return { key, value, label: date.toLocaleDateString('it-IT', { weekday: 'short' }) }
    })
    const max = Math.max(1, ...points.map(point => Math.abs(point.value)))
    return points.map(point => ({ ...point, height: Math.max(8, Math.round((Math.abs(point.value) / max) * 84)) }))
  }, [transactions])

  return (
    <AppShell userEmail={user.email} onSignOut={() => supabase.auth.signOut()}>
      <div className="mx-auto max-w-[1500px]">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <div className="mb-2 flex items-center gap-2 text-sm text-emerald-300">
              <Sparkles size={15} />
              Panoramica finanziaria
            </div>
            <h1 className="text-3xl font-semibold tracking-tight text-white md:text-4xl">Buongiorno, Lorenzo</h1>
            <p className="mt-2 text-sm text-slate-500">Ecco come stanno andando le tue finanze.</p>
          </div>
          <div className="flex items-center gap-2 rounded-xl border border-white/[0.07] bg-white/[0.025] px-3 py-2 text-xs text-slate-400">
            <CalendarDays size={16} />
            Aggiornato in tempo reale
          </div>
        </div>

        <section className="mt-7 grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          <MetricCard title="Patrimonio netto" value={euro.format(totals.balance)} subtitle={`${accounts.length} ${accounts.length === 1 ? 'conto collegato' : 'conti collegati'}`} icon={<WalletCards size={20} />} tone="neutral" />
          <MetricCard title="Entrate totali" value={euro.format(totals.income)} subtitle="Dati registrati" icon={<TrendingUp size={20} />} tone="positive" />
          <MetricCard title="Uscite totali" value={euro.format(totals.expense)} subtitle="Dati registrati" icon={<TrendingDown size={20} />} tone="negative" />
          <MetricCard title="Tasso di risparmio" value={`${totals.savingsRate.toFixed(1)}%`} subtitle={totals.income > 0 ? 'Entrate meno uscite' : 'Aggiungi un’entrata'} icon={<ArrowUpRight size={20} />} tone="accent" />
        </section>

        <section className="mt-6 grid gap-6 xl:grid-cols-[minmax(0,1.5fr)_minmax(320px,0.8fr)]">
          <Card className="min-h-[350px]">
            <div className="flex items-center justify-between gap-4">
              <div>
                <p className="text-sm text-slate-500">Cash flow</p>
                <h2 className="mt-1 text-xl font-semibold text-white">Ultimi 7 giorni</h2>
              </div>
              <span className="rounded-full border border-white/[0.07] bg-white/[0.025] px-3 py-1.5 text-xs text-slate-400">Vista settimanale</span>
            </div>
            <div className="mt-10 flex h-48 items-end gap-3 sm:gap-5">
              {recentSeven.map(point => (
                <div key={point.key} className="flex min-w-0 flex-1 flex-col items-center gap-3">
                  <div className="flex h-32 w-full items-end justify-center rounded-xl bg-white/[0.018] px-1.5 pb-1.5">
                    <div
                      title={`${point.key}: ${euro.format(point.value)}`}
                      className={`w-full max-w-10 rounded-lg ${point.value >= 0 ? 'bg-gradient-to-t from-emerald-500/55 to-emerald-300' : 'bg-gradient-to-t from-rose-600/55 to-rose-400'}`}
                      style={{ height: `${point.height}px` }}
                    />
                  </div>
                  <span className="text-xs capitalize text-slate-600">{point.label}</span>
                </div>
              ))}
            </div>
            <div className="mt-5 flex flex-wrap items-center gap-5 border-t border-white/[0.05] pt-4 text-xs text-slate-500">
              <span className="flex items-center gap-2"><i className="h-2 w-2 rounded-full bg-emerald-400" /> Entrate nette</span>
              <span className="flex items-center gap-2"><i className="h-2 w-2 rounded-full bg-rose-400" /> Uscite nette</span>
            </div>
          </Card>

          <Card>
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-slate-500">I tuoi conti</p>
                <h2 className="mt-1 text-xl font-semibold text-white">Liquidità</h2>
              </div>
              <button type="button" className="rounded-xl border border-white/[0.07] p-2 text-slate-400 transition hover:text-white"><ArrowRight size={18} /></button>
            </div>
            <div className="mt-5 space-y-3">
              {accountBalances.length === 0 ? (
                <div className="rounded-xl border border-dashed border-white/[0.09] p-5 text-center text-sm text-slate-500">Crea il tuo primo conto per iniziare.</div>
              ) : accountBalances.map((account, index) => {
                const Icon = accountIcons[index % accountIcons.length]
                return (
                  <div key={account.id} className="flex items-center gap-3 rounded-xl border border-white/[0.05] bg-white/[0.018] p-3.5">
                    <div className="grid h-10 w-10 place-items-center rounded-xl bg-white/[0.045] text-emerald-300"><Icon size={20} /></div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium text-slate-200">{account.name}</p>
                      <p className="mt-0.5 text-xs capitalize text-slate-600">{account.type.replace('_', ' ')}</p>
                    </div>
                    <p className="text-sm font-semibold text-white">{euro.format(account.computedBalance)}</p>
                  </div>
                )
              })}
            </div>
          </Card>
        </section>

        <section className="mt-6 grid gap-6 xl:grid-cols-[minmax(320px,0.75fr)_minmax(0,1.25fr)]">
          <div className="grid gap-6 sm:grid-cols-2 xl:grid-cols-1">
            <Card>
              <div className="flex items-center gap-3">
                <div className="grid h-10 w-10 place-items-center rounded-xl bg-emerald-400/10 text-emerald-300"><Plus size={19} /></div>
                <div><h2 className="font-semibold text-white">Nuovo conto</h2><p className="text-xs text-slate-500">Aggiungi banca, carta o contanti</p></div>
              </div>
              <div className="mt-4 flex gap-2">
                <input className="min-w-0 flex-1 rounded-xl border border-white/[0.08] bg-[#080d19] px-3.5 py-3 text-sm outline-none transition placeholder:text-slate-700 focus:border-emerald-400/40" placeholder="Es. Revolut" value={accountName} onChange={event => setAccountName(event.target.value)} onKeyDown={event => event.key === 'Enter' && void addAccount()} />
                <button type="button" disabled={saving} onClick={() => void addAccount()} className="rounded-xl bg-emerald-400 px-4 font-semibold text-slate-950 transition hover:bg-emerald-300 disabled:opacity-50"><Plus size={20} /></button>
              </div>
            </Card>

            <Card>
              <div className="flex items-center gap-3">
                <div className="grid h-10 w-10 place-items-center rounded-xl bg-cyan-400/10 text-cyan-300"><ArrowDownLeft size={19} /></div>
                <div><h2 className="font-semibold text-white">Nuovo movimento</h2><p className="text-xs text-slate-500">Registra entrata o uscita</p></div>
              </div>
              <div className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-1 2xl:grid-cols-2">
                <select className="rounded-xl border border-white/[0.08] bg-[#080d19] px-3.5 py-3 text-sm outline-none" value={txAccount} onChange={event => setTxAccount(event.target.value)}>
                  <option value="">Seleziona conto</option>
                  {accounts.map(account => <option key={account.id} value={account.id}>{account.name}</option>)}
                </select>
                <select className="rounded-xl border border-white/[0.08] bg-[#080d19] px-3.5 py-3 text-sm outline-none" value={txKind} onChange={event => setTxKind(event.target.value as 'income' | 'expense')}>
                  <option value="expense">Uscita</option>
                  <option value="income">Entrata</option>
                </select>
                <input className="rounded-xl border border-white/[0.08] bg-[#080d19] px-3.5 py-3 text-sm outline-none placeholder:text-slate-700" inputMode="decimal" placeholder="Importo" value={txAmount} onChange={event => setTxAmount(event.target.value)} />
                <input className="rounded-xl border border-white/[0.08] bg-[#080d19] px-3.5 py-3 text-sm outline-none" type="date" value={txDate} onChange={event => setTxDate(event.target.value)} />
                <input className="rounded-xl border border-white/[0.08] bg-[#080d19] px-3.5 py-3 text-sm outline-none placeholder:text-slate-700 sm:col-span-2 xl:col-span-1 2xl:col-span-2" placeholder="Descrizione" value={txDescription} onChange={event => setTxDescription(event.target.value)} />
              </div>
              <button type="button" disabled={saving} onClick={() => void addTransaction()} className="mt-3 w-full rounded-xl bg-emerald-400 px-4 py-3 text-sm font-semibold text-slate-950 transition hover:bg-emerald-300 disabled:opacity-50">Salva movimento</button>
            </Card>
          </div>

          <Card>
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="text-sm text-slate-500">Attività recente</p>
                <h2 className="mt-1 text-xl font-semibold text-white">Ultimi movimenti</h2>
              </div>
              <button type="button" className="text-xs font-medium text-emerald-300">Vedi tutti</button>
            </div>
            <div className="mt-5 divide-y divide-white/[0.05]">
              {transactions.length === 0 ? (
                <div className="rounded-xl border border-dashed border-white/[0.09] py-10 text-center text-sm text-slate-500">Nessun movimento registrato.</div>
              ) : transactions.slice(0, 7).map(transaction => {
                const isIncome = transaction.kind === 'income'
                return (
                  <div key={transaction.id} className="flex items-center gap-3 py-4">
                    <div className={`grid h-10 w-10 place-items-center rounded-xl ${isIncome ? 'bg-emerald-400/10 text-emerald-300' : 'bg-rose-400/10 text-rose-300'}`}>
                      {isIncome ? <ArrowDownLeft size={19} /> : <ArrowUpRight size={19} />}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium text-slate-200">{transaction.description || (isIncome ? 'Entrata' : 'Uscita')}</p>
                      <p className="mt-1 text-xs text-slate-600">{dateFormatter.format(new Date(`${transaction.transaction_date}T12:00:00`))}</p>
                    </div>
                    <p className={`text-sm font-semibold ${isIncome ? 'text-emerald-300' : 'text-rose-300'}`}>{isIncome ? '+' : '−'} {shortEuro.format(Number(transaction.amount))}</p>
                  </div>
                )
              })}
            </div>
          </Card>
        </section>

        {error && <p className="mt-5 rounded-xl border border-rose-400/20 bg-rose-500/[0.08] p-3 text-sm text-rose-200">{error}</p>}
      </div>
    </AppShell>
  )
}

function MetricCard({ title, value, subtitle, icon, tone }: { title: string; value: string; subtitle: string; icon: ReactNode; tone: 'neutral' | 'positive' | 'negative' | 'accent' }) {
  const tones = {
    neutral: 'text-slate-300 bg-white/[0.035]',
    positive: 'text-emerald-300 bg-emerald-400/10',
    negative: 'text-rose-300 bg-rose-400/10',
    accent: 'text-cyan-300 bg-cyan-400/10',
  }
  return (
    <Card className="relative overflow-hidden">
      <div className="absolute -right-12 -top-12 h-28 w-28 rounded-full bg-emerald-400/[0.035] blur-2xl" />
      <div className="relative flex items-start justify-between gap-3">
        <div>
          <p className="text-sm text-slate-500">{title}</p>
          <p className="mt-3 text-2xl font-semibold tracking-tight text-white 2xl:text-3xl">{value}</p>
          <p className="mt-2 text-xs text-slate-600">{subtitle}</p>
        </div>
        <div className={`grid h-10 w-10 place-items-center rounded-xl ${tones[tone]}`}>{icon}</div>
      </div>
    </Card>
  )
}
