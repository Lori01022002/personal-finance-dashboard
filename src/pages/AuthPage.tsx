import { useState } from 'react'
import { supabase } from '../lib/supabase'

type AuthMode = 'login' | 'signup' | 'forgot' | 'reset'

export function AuthPage({ initialMode = 'login', onPasswordUpdated }: { initialMode?: AuthMode; onPasswordUpdated?: () => void }) {
  const [mode, setMode] = useState<AuthMode>(initialMode)
  const [firstName, setFirstName] = useState('')
  const [lastName, setLastName] = useState('')
  const [birthYear, setBirthYear] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [message, setMessage] = useState('')
  const [loading, setLoading] = useState(false)

  async function submit() {
    setLoading(true)
    setMessage('')

    if ((mode === 'signup' || mode === 'reset') && password.length < 8) {
      setLoading(false)
      return setMessage('La password deve contenere almeno 8 caratteri.')
    }
    if ((mode === 'signup' || mode === 'reset') && password !== confirmPassword) {
      setLoading(false)
      return setMessage('Le password non coincidono.')
    }

    if (mode === 'forgot') {
      const redirectTo = `${window.location.origin}/`
      const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo })
      setLoading(false)
      setMessage(error ? error.message : 'Ti abbiamo inviato un link per reimpostare la password. Controlla anche lo spam.')
      return
    }

    if (mode === 'reset') {
      const { error } = await supabase.auth.updateUser({ password })
      setLoading(false)
      if (error) setMessage(error.message)
      else {
        setMessage('Password aggiornata correttamente.')
        onPasswordUpdated?.()
      }
      return
    }

    const result = mode === 'login'
      ? await supabase.auth.signInWithPassword({ email, password })
      : await supabase.auth.signUp({
          email,
          password,
          options: {
            data: {
              first_name: firstName.trim(),
              last_name: lastName.trim(),
              birth_year: birthYear ? Number(birthYear) : null,
            },
          },
        })

    setLoading(false)
    if (result.error) setMessage(result.error.message)
    else if (mode === 'signup') setMessage('Registrazione completata. Controlla la tua email se la conferma è attiva.')
  }

  const title = mode === 'login' ? 'Bentornato' : mode === 'signup' ? 'Crea il tuo account' : mode === 'forgot' ? 'Recupera la password' : 'Scegli una nuova password'
  const subtitle = mode === 'forgot'
    ? 'Inserisci la tua email e riceverai il link di recupero.'
    : mode === 'reset'
      ? 'Inserisci e conferma la nuova password.'
      : 'I dati vengono sincronizzati in modo sicuro tramite Supabase.'

  return (
    <main className="auth-screen grid min-h-screen place-items-center bg-[#070b16] p-6 text-slate-100">
      <div className="auth-card w-full max-w-md rounded-3xl border border-slate-800 bg-slate-900 p-7 shadow-2xl">
        <p className="mb-2 text-sm text-blue-300">Personal Finance OS</p>
        <h1 className="text-3xl font-semibold">{title}</h1>
        <p className="mt-2 text-slate-400">{subtitle}</p>
        <form className="mt-6 space-y-4" onSubmit={(event) => { event.preventDefault(); void submit() }}>
          {mode === 'signup' && <>
            <div className="grid grid-cols-2 gap-3">
              <input className="w-full rounded-xl border border-slate-700 bg-slate-950 px-4 py-3" id="given-name" name="given-name" autoComplete="given-name" placeholder="Nome" value={firstName} onChange={e => setFirstName(e.target.value)} />
              <input className="w-full rounded-xl border border-slate-700 bg-slate-950 px-4 py-3" id="family-name" name="family-name" autoComplete="family-name" placeholder="Cognome" value={lastName} onChange={e => setLastName(e.target.value)} />
            </div>
            <input className="w-full rounded-xl border border-slate-700 bg-slate-950 px-4 py-3" id="birth-year" name="birth-year" autoComplete="bday-year" type="number" min="1900" max={new Date().getFullYear()} placeholder="Anno di nascita" value={birthYear} onChange={e => setBirthYear(e.target.value)} />
          </>}
          {mode !== 'reset' && <input className="w-full rounded-xl border border-slate-700 bg-slate-950 px-4 py-3" id="email" name="username" autoComplete="username" inputMode="email" type="email" placeholder="Email" value={email} onChange={e => setEmail(e.target.value)} />}
          {mode !== 'forgot' && <input className="w-full rounded-xl border border-slate-700 bg-slate-950 px-4 py-3" id="password" name="password" autoComplete={mode === 'login' ? 'current-password' : 'new-password'} type="password" placeholder={mode === 'reset' ? 'Nuova password' : 'Password'} value={password} onChange={e => setPassword(e.target.value)} />}
          {(mode === 'signup' || mode === 'reset') && <input className="w-full rounded-xl border border-slate-700 bg-slate-950 px-4 py-3" id="confirm-password" name="confirm-password" autoComplete="new-password" type="password" placeholder="Conferma password" value={confirmPassword} onChange={e => setConfirmPassword(e.target.value)} />}
          <button type="submit" disabled={loading} className="auth-submit w-full rounded-xl bg-blue-400 px-4 py-3 font-semibold text-slate-950 disabled:opacity-50">
            {loading ? 'Attendi…' : mode === 'login' ? 'Accedi' : mode === 'signup' ? 'Registrati' : mode === 'forgot' ? 'Invia link di recupero' : 'Aggiorna password'}
          </button>
          {message && <p className="rounded-xl border border-amber-400/20 bg-amber-400/10 p-3 text-sm text-amber-200">{message}</p>}
        </form>
        {mode === 'login' && <button className="mt-4 block text-sm text-blue-300 hover:text-blue-200" onClick={() => { setMode('forgot'); setMessage('') }}>Password dimenticata?</button>}
        {mode !== 'reset' && <button className="mt-5 text-sm text-slate-300 underline" onClick={() => { setMode(mode === 'login' ? 'signup' : 'login'); setMessage('') }}>
          {mode === 'login' ? 'Non hai un account? Registrati' : 'Torna all’accesso'}
        </button>}
      </div>
    </main>
  )
}
