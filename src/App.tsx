import { useEffect, useState } from 'react'
import type { Session } from '@supabase/supabase-js'
import { supabase } from './lib/supabase'
import { AuthPage } from './pages/AuthPage'
import { DashboardPage } from './pages/DashboardPage'
import { LegalPage } from './pages/LegalPage'

export default function App() {
  const [session, setSession] = useState<Session | null>(null)
  const [loading, setLoading] = useState(true)
  const [passwordRecovery, setPasswordRecovery] = useState(false)

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => { setSession(data.session); setLoading(false) })
    const { data } = supabase.auth.onAuthStateChange((event, next) => {
      setSession(next)
      if (event === 'PASSWORD_RECOVERY') setPasswordRecovery(true)
    })
    return () => data.subscription.unsubscribe()
  }, [])

  const path = window.location.pathname
  if (path === '/privacy' || path === '/terms' || path === '/support') return <LegalPage page={path.slice(1) as 'privacy' | 'terms' | 'support'} />

  if (loading) return <div className="grid min-h-screen place-items-center bg-[#070b16] text-slate-100">Caricamento…</div>
  if (passwordRecovery) return <AuthPage initialMode="reset" onPasswordUpdated={() => setPasswordRecovery(false)} />
  return session ? <DashboardPage user={session.user} /> : <AuthPage />
}
