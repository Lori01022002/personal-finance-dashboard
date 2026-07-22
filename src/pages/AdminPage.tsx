import { useEffect, useMemo, useState } from 'react'
import type { User } from '@supabase/supabase-js'
import { Activity, ArrowLeft, CalendarDays, CreditCard, Database, RefreshCw, ShieldCheck, Users, WalletCards } from 'lucide-react'
import { supabase } from '../lib/supabase'
import { Card } from '../components/Card'

type AdminOverview = {
  total_users: number
  new_users_7d: number
  new_users_30d: number
  active_users_30d: number
  total_accounts: number
  total_transactions: number
  recurring_transactions: number
}

type AdminUserRow = {
  id: string
  email: string | null
  first_name: string | null
  last_name: string | null
  created_at: string
  last_sign_in_at: string | null
}

const emptyOverview: AdminOverview = {
  total_users: 0,
  new_users_7d: 0,
  new_users_30d: 0,
  active_users_30d: 0,
  total_accounts: 0,
  total_transactions: 0,
  recurring_transactions: 0,
}

const dateTime = new Intl.DateTimeFormat('it-IT', { dateStyle: 'medium', timeStyle: 'short' })

export function AdminPage({ user }: { user: User }) {
  const [authorized, setAuthorized] = useState<boolean | null>(null)
  const [overview, setOverview] = useState<AdminOverview>(emptyOverview)
  const [users, setUsers] = useState<AdminUserRow[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  async function loadAdminData() {
    setLoading(true)
    setError('')
    const { data: isAdmin, error: roleError } = await supabase.rpc('is_velior_admin')
    if (roleError) {
      setAuthorized(false)
      setError('La configurazione amministratore non è ancora stata installata su Supabase.')
      setLoading(false)
      return
    }
    if (!isAdmin) {
      setAuthorized(false)
      setLoading(false)
      return
    }
    setAuthorized(true)
    const [overviewResult, usersResult] = await Promise.all([
      supabase.rpc('admin_get_overview'),
      supabase.rpc('admin_get_users', { result_limit: 100 }),
    ])
    if (overviewResult.error || usersResult.error) {
      setError(overviewResult.error?.message || usersResult.error?.message || 'Impossibile caricare la dashboard amministratore.')
    } else {
      setOverview((overviewResult.data || emptyOverview) as AdminOverview)
      setUsers((usersResult.data || []) as AdminUserRow[])
    }
    setLoading(false)
  }

  useEffect(() => { void loadAdminData() }, [])

  const signedInLast30Days = useMemo(() => users.filter(item => item.last_sign_in_at && Date.now() - new Date(item.last_sign_in_at).getTime() <= 30 * 86400000).length, [users])

  if (loading && authorized === null) return <div className="grid min-h-screen place-items-center bg-[#070b16] text-slate-300">Verifica accesso amministratore…</div>

  if (authorized === false) return <div className="grid min-h-screen place-items-center bg-[#070b16] px-5 text-slate-100"><Card className="w-full max-w-lg p-8 text-center"><ShieldCheck className="mx-auto h-12 w-12 text-rose-300"/><h1 className="mt-5 text-2xl font-semibold">Accesso non autorizzato</h1><p className="mt-3 text-sm leading-6 text-slate-500">Questa area è riservata esclusivamente all’amministratore di Velior.</p>{error && <p className="mt-4 rounded-2xl border border-amber-400/15 bg-amber-400/5 p-3 text-xs text-amber-200">{error}</p>}<a href="/app" className="primary-button mt-6 inline-flex justify-center">Torna a Velior</a></Card></div>

  const metrics = [
    { label: 'Utenti registrati', value: overview.total_users, icon: Users },
    { label: 'Nuovi negli ultimi 7 giorni', value: overview.new_users_7d, icon: CalendarDays },
    { label: 'Attivi negli ultimi 30 giorni', value: overview.active_users_30d || signedInLast30Days, icon: Activity },
    { label: 'Conti creati', value: overview.total_accounts, icon: WalletCards },
    { label: 'Movimenti registrati', value: overview.total_transactions, icon: CreditCard },
    { label: 'Ricorrenze attive', value: overview.recurring_transactions, icon: Database },
  ]

  return <div className="min-h-screen bg-[#070b16] text-slate-100">
    <header className="sticky top-0 z-20 border-b border-white/[0.06] bg-[#070b16]/90 backdrop-blur-xl"><div className="mx-auto flex h-20 max-w-7xl items-center justify-between px-4 sm:px-6"><div><p className="text-xs font-semibold uppercase tracking-[0.2em] text-blue-300">Velior</p><h1 className="text-lg font-semibold">Dashboard amministratore</h1></div><div className="flex items-center gap-2"><button type="button" onClick={() => void loadAdminData()} className="secondary-button" disabled={loading}><RefreshCw size={16} className={loading ? 'animate-spin' : ''}/>Aggiorna</button><a href="/app" className="secondary-button"><ArrowLeft size={16}/>App utente</a></div></div></header>
    <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      <div className="mb-7"><p className="section-kicker">Centro di controllo</p><h2 className="mt-2 text-3xl font-semibold tracking-[-0.04em]">Panoramica</h2><p className="mt-2 text-sm text-slate-500">Metriche operative senza mostrare saldi, importi o descrizioni finanziarie degli utenti.</p></div>
      {error && <div className="mb-5 rounded-2xl border border-rose-400/15 bg-rose-400/5 p-4 text-sm text-rose-200">{error}</div>}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">{metrics.map(({ label, value, icon: Icon }) => <Card key={label} className="p-5"><div className="flex items-center justify-between"><div><p className="text-sm text-slate-500">{label}</p><p className="mt-2 text-3xl font-semibold tracking-tight">{value.toLocaleString('it-IT')}</p></div><div className="grid h-11 w-11 place-items-center rounded-2xl bg-blue-400/10 text-blue-300"><Icon size={21}/></div></div></Card>)}</div>
      <Card className="mt-6 overflow-hidden"><div className="flex flex-col gap-2 border-b border-white/[0.06] p-5 sm:flex-row sm:items-center sm:justify-between"><div><h3 className="font-semibold">Utenti recenti</h3><p className="mt-1 text-xs text-slate-500">Mostriamo solo dati account essenziali, non informazioni finanziarie.</p></div><span className="text-xs text-slate-600">Accesso: {user.email}</span></div><div className="overflow-x-auto"><table className="w-full min-w-[720px] text-left text-sm"><thead className="border-b border-white/[0.06] text-xs uppercase tracking-wide text-slate-600"><tr><th className="px-5 py-3">Utente</th><th className="px-5 py-3">Email</th><th className="px-5 py-3">Registrazione</th><th className="px-5 py-3">Ultimo accesso</th></tr></thead><tbody>{users.map(item => <tr key={item.id} className="border-b border-white/[0.04] last:border-0"><td className="px-5 py-4 font-medium">{[item.first_name, item.last_name].filter(Boolean).join(' ') || 'Nome non indicato'}</td><td className="px-5 py-4 text-slate-400">{item.email || '—'}</td><td className="px-5 py-4 text-slate-500">{dateTime.format(new Date(item.created_at))}</td><td className="px-5 py-4 text-slate-500">{item.last_sign_in_at ? dateTime.format(new Date(item.last_sign_in_at)) : 'Mai'}</td></tr>)}</tbody></table>{!users.length && !loading && <p className="p-8 text-center text-sm text-slate-500">Nessun utente disponibile.</p>}</div></Card>
    </main>
  </div>
}
