import { useEffect, useMemo, useState } from 'react'
import type { User } from '@supabase/supabase-js'
import { Plus, LogOut, WalletCards, TrendingUp, TrendingDown } from 'lucide-react'
import { supabase } from '../lib/supabase'
import type { Account, Transaction } from '../types/finance'
import { Card } from '../components/Card'

const euro = new Intl.NumberFormat('it-IT', { style: 'currency', currency: 'EUR' })

export function DashboardPage({ user }: { user: User }) {
  const [accounts, setAccounts] = useState<Account[]>([])
  const [transactions, setTransactions] = useState<Transaction[]>([])
  const [accountName, setAccountName] = useState('Conto principale')
  const [txAccount, setTxAccount] = useState('')
  const [txType, setTxType] = useState<'income' | 'expense'>('expense')
  const [txAmount, setTxAmount] = useState('')
  const [txCategory, setTxCategory] = useState('Altro')
  const [txDescription, setTxDescription] = useState('')
  const [error, setError] = useState('')

  async function load() {
    const [a, t] = await Promise.all([
      supabase.from('accounts').select('*').order('created_at'),
      supabase.from('transactions').select('*').order('occurred_on', { ascending: false }).limit(100),
    ])
    if (a.error || t.error) setError(a.error?.message || t.error?.message || 'Errore')
    else {
      setAccounts((a.data || []) as Account[])
      setTransactions((t.data || []) as Transaction[])
      if (!txAccount && a.data?.[0]?.id) setTxAccount(a.data[0].id)
    }
  }

  useEffect(() => { load() }, [])

  async function addAccount() {
    const { error } = await supabase.from('accounts').insert({ user_id: user.id, name: accountName, type: 'bank', opening_balance: 0 })
    if (error) setError(error.message); else { setAccountName(''); await load() }
  }

  async function addTransaction() {
    const amount = Number(txAmount.replace(',', '.'))
    if (!txAccount || !Number.isFinite(amount) || amount <= 0) return setError('Inserisci conto e importo validi.')
    const { error } = await supabase.from('transactions').insert({
      user_id: user.id,
      account_id: txAccount,
      type: txType,
      amount,
      category: txCategory,
      description: txDescription || null,
      occurred_on: new Date().toISOString().slice(0, 10),
    })
    if (error) setError(error.message)
    else { setTxAmount(''); setTxDescription(''); setError(''); await load() }
  }

  const totals = useMemo(() => {
    const income = transactions.filter(t => t.type === 'income').reduce((s, t) => s + Number(t.amount), 0)
    const expense = transactions.filter(t => t.type === 'expense').reduce((s, t) => s + Number(t.amount), 0)
    const opening = accounts.reduce((s, a) => s + Number(a.opening_balance), 0)
    return { income, expense, balance: opening + income - expense }
  }, [accounts, transactions])

  return (
    <main className="min-h-screen bg-slate-950 p-4 md:p-8">
      <div className="mx-auto max-w-6xl">
        <header className="mb-8 flex items-center justify-between gap-4">
          <div><p className="text-sm text-emerald-400">Personal Finance OS</p><h1 className="text-3xl font-semibold">Dashboard</h1><p className="text-sm text-slate-400">{user.email}</p></div>
          <button onClick={() => supabase.auth.signOut()} className="flex items-center gap-2 rounded-xl border border-slate-700 px-4 py-2"><LogOut size={18}/> Esci</button>
        </header>

        <section className="grid gap-4 md:grid-cols-3">
          <Card><div className="flex items-center justify-between"><span className="text-slate-400">Saldo</span><WalletCards size={20}/></div><p className="mt-3 text-3xl font-semibold">{euro.format(totals.balance)}</p></Card>
          <Card><div className="flex items-center justify-between"><span className="text-slate-400">Entrate</span><TrendingUp size={20}/></div><p className="mt-3 text-3xl font-semibold text-emerald-400">{euro.format(totals.income)}</p></Card>
          <Card><div className="flex items-center justify-between"><span className="text-slate-400">Uscite</span><TrendingDown size={20}/></div><p className="mt-3 text-3xl font-semibold text-rose-400">{euro.format(totals.expense)}</p></Card>
        </section>

        <section className="mt-6 grid gap-6 lg:grid-cols-2">
          <Card>
            <h2 className="text-xl font-medium">Aggiungi conto</h2>
            <div className="mt-4 flex gap-3"><input className="min-w-0 flex-1 rounded-xl border border-slate-700 bg-slate-950 px-4 py-3" value={accountName} onChange={e=>setAccountName(e.target.value)} /><button onClick={addAccount} className="rounded-xl bg-emerald-500 px-4 text-slate-950"><Plus/></button></div>
            <div className="mt-5 space-y-2">{accounts.length === 0 ? <p className="text-slate-400">Nessun conto.</p> : accounts.map(a => <div key={a.id} className="rounded-xl bg-slate-950 px-4 py-3">{a.name}</div>)}</div>
          </Card>

          <Card>
            <h2 className="text-xl font-medium">Nuovo movimento</h2>
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              <select className="rounded-xl border border-slate-700 bg-slate-950 px-4 py-3" value={txAccount} onChange={e=>setTxAccount(e.target.value)}><option value="">Seleziona conto</option>{accounts.map(a=><option key={a.id} value={a.id}>{a.name}</option>)}</select>
              <select className="rounded-xl border border-slate-700 bg-slate-950 px-4 py-3" value={txType} onChange={e=>setTxType(e.target.value as 'income'|'expense')}><option value="expense">Uscita</option><option value="income">Entrata</option></select>
              <input className="rounded-xl border border-slate-700 bg-slate-950 px-4 py-3" placeholder="Importo" value={txAmount} onChange={e=>setTxAmount(e.target.value)} />
              <input className="rounded-xl border border-slate-700 bg-slate-950 px-4 py-3" placeholder="Categoria" value={txCategory} onChange={e=>setTxCategory(e.target.value)} />
              <input className="sm:col-span-2 rounded-xl border border-slate-700 bg-slate-950 px-4 py-3" placeholder="Descrizione" value={txDescription} onChange={e=>setTxDescription(e.target.value)} />
            </div>
            <button onClick={addTransaction} className="mt-4 w-full rounded-xl bg-emerald-500 px-4 py-3 font-medium text-slate-950">Salva movimento</button>
          </Card>
        </section>

        <Card className="mt-6">
          <h2 className="text-xl font-medium">Ultimi movimenti</h2>
          <div className="mt-4 divide-y divide-slate-800">{transactions.length === 0 ? <p className="text-slate-400">Nessun movimento.</p> : transactions.map(t => <div key={t.id} className="flex items-center justify-between py-3"><div><p>{t.description || t.category}</p><p className="text-sm text-slate-400">{t.category} · {t.occurred_on}</p></div><p className={t.type==='income'?'text-emerald-400':'text-rose-400'}>{t.type==='income'?'+':'-'} {euro.format(Number(t.amount))}</p></div>)}</div>
        </Card>
        {error && <p className="mt-4 rounded-xl border border-rose-800 bg-rose-950/40 p-3 text-rose-300">{error}</p>}
      </div>
    </main>
  )
}
