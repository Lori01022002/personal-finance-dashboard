import { useState } from 'react'
import { supabase } from '../lib/supabase'

export function AuthPage() {
  const [mode, setMode] = useState<'login' | 'signup'>('login')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [message, setMessage] = useState('')
  const [loading, setLoading] = useState(false)

  async function submit() {
    setLoading(true)
    setMessage('')
    const result = mode === 'login'
      ? await supabase.auth.signInWithPassword({ email, password })
      : await supabase.auth.signUp({ email, password })
    setLoading(false)
    if (result.error) setMessage(result.error.message)
    else if (mode === 'signup') setMessage('Registrazione completata. Controlla la tua email se la conferma è attiva.')
  }

  return (
    <main className="grid min-h-screen place-items-center p-6">
      <div className="w-full max-w-md rounded-3xl border border-slate-800 bg-slate-900 p-7 shadow-2xl">
        <p className="mb-2 text-sm text-emerald-400">Personal Finance OS</p>
        <h1 className="text-3xl font-semibold">{mode === 'login' ? 'Bentornato' : 'Crea il tuo account'}</h1>
        <p className="mt-2 text-slate-400">I dati vengono sincronizzati tramite Supabase.</p>
        <div className="mt-6 space-y-4">
          <input className="w-full rounded-xl border border-slate-700 bg-slate-950 px-4 py-3" type="email" placeholder="Email" value={email} onChange={(e) => setEmail(e.target.value)} />
          <input className="w-full rounded-xl border border-slate-700 bg-slate-950 px-4 py-3" type="password" placeholder="Password" value={password} onChange={(e) => setPassword(e.target.value)} />
          <button onClick={submit} disabled={loading} className="w-full rounded-xl bg-emerald-500 px-4 py-3 font-medium text-slate-950 disabled:opacity-50">
            {loading ? 'Attendi…' : mode === 'login' ? 'Accedi' : 'Registrati'}
          </button>
          {message && <p className="text-sm text-amber-300">{message}</p>}
        </div>
        <button className="mt-5 text-sm text-slate-300 underline" onClick={() => setMode(mode === 'login' ? 'signup' : 'login')}>
          {mode === 'login' ? 'Non hai un account? Registrati' : 'Hai già un account? Accedi'}
        </button>
      </div>
    </main>
  )
}
