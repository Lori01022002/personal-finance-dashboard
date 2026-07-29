import { useEffect, useState } from 'react'
import type { Session } from '@supabase/supabase-js'
import { supabase } from './lib/supabase'
import { AuthPage } from './pages/AuthPage'
import { DashboardPage } from './pages/DashboardPage'
import { LegalPage } from './pages/LegalPage'
import { LandingPage } from './pages/LandingPage'
import { CookieNotice } from './components/CookieNotice'
import { AdminPage } from './pages/AdminPage'
import { DemoPage } from './pages/DemoPage'

export default function App() {
  const [session, setSession] = useState<Session | null>(null)
  const [loading, setLoading] = useState(true)
  const [passwordRecovery, setPasswordRecovery] = useState(false)
  const [demoMode, setDemoMode] = useState(false)
  const [demoWantsSignup, setDemoWantsSignup] = useState(false)

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => { setSession(data.session); setLoading(false) })
    const { data } = supabase.auth.onAuthStateChange((event, next) => {
      setSession(next)
      if (event === 'PASSWORD_RECOVERY') setPasswordRecovery(true)
    })
    return () => data.subscription.unsubscribe()
  }, [])

  const path = window.location.pathname.replace(/\/+$/, '') || '/'
  if (path === '/privacy' || path === '/terms' || path === '/cookies' || path === '/licenses' || path === '/support' || path === '/account-delete') {
    const legalPage = (path === '/account-delete' ? 'account-delete' : path.slice(1)) as 'privacy' | 'terms' | 'cookies' | 'licenses' | 'support' | 'account-delete'
    return <><LegalPage page={legalPage} /><CookieNotice /></>
  }
  if (path === '/') return <><LandingPage signedIn={Boolean(session)} /><CookieNotice /></>


  if (demoMode) return <><DemoPage onExit={() => setDemoMode(false)} onCreateAccount={() => { setDemoMode(false); setDemoWantsSignup(true) }} /><CookieNotice /></>

  if (loading) return <div className="grid min-h-screen place-items-center bg-[#070b16] text-slate-100">Caricamento…</div>
  if (path === '/admin') return <>{session ? <AdminPage user={session.user} /> : <AuthPage initialMode={demoWantsSignup ? 'signup' : 'login'} onTryDemo={() => { setDemoWantsSignup(false); setDemoMode(true) }} />}<CookieNotice /></>

  if (passwordRecovery) return <><AuthPage initialMode="reset" onPasswordUpdated={() => setPasswordRecovery(false)} /><CookieNotice /></>
  return <>{session ? <DashboardPage user={session.user} /> : <AuthPage initialMode={demoWantsSignup ? 'signup' : 'login'} onTryDemo={() => { setDemoWantsSignup(false); setDemoMode(true) }} />}<CookieNotice /></>
}
