import { FormEvent, useState } from 'react'
import { supabase } from '../lib/supabase'
import { notifySuccessfulLogin } from '../lib/loginSecurity'

type AuthMode = 'login' | 'signup' | 'forgot' | 'reset'

type AuthPageProps = {
  initialMode?: AuthMode
  onPasswordUpdated?: () => void
  onTryDemo?: () => void
}

const inputClass = 'w-full rounded-xl border border-slate-700 bg-slate-950 px-4 py-3 text-slate-100 placeholder:text-slate-500'

export function AuthPage({ initialMode = 'login', onPasswordUpdated, onTryDemo }: AuthPageProps) {
  const [mode, setMode] = useState<AuthMode>(initialMode)
  const [firstName, setFirstName] = useState('')
  const [lastName, setLastName] = useState('')
  const [birthYear, setBirthYear] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [acceptedTerms, setAcceptedTerms] = useState(false)
  const [marketingConsent, setMarketingConsent] = useState(false)
  const [message, setMessage] = useState('')
  const [loading, setLoading] = useState(false)

  function switchMode(nextMode: AuthMode) {
    setMode(nextMode)
    setMessage('')
    setPassword('')
    setConfirmPassword('')
  }

  async function handleLogin(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setLoading(true)
    setMessage('')

    const formData = new FormData(event.currentTarget)
    const loginEmail = String(formData.get('username') ?? '').trim()
    const loginPassword = String(formData.get('password') ?? '')

    const { error } = await supabase.auth.signInWithPassword({ email: loginEmail, password: loginPassword })

    setLoading(false)
    if (error) {
      setMessage(error.message)
      return
    }

    // Non attendiamo l'invio: l'utente entra subito nell'app anche se il
    // servizio email è temporaneamente indisponibile.
    void notifySuccessfulLogin()
  }

  async function handleSignup(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setMessage('')

    if (!acceptedTerms) return setMessage('Per registrarti devi accettare i Termini di utilizzo e dichiarare di aver letto la Privacy Policy.')
    if (password.length < 8) return setMessage('La password deve contenere almeno 8 caratteri.')
    if (password !== confirmPassword) return setMessage('Le password non coincidono.')

    setLoading(true)
    const { error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: {
          first_name: firstName.trim(),
          last_name: lastName.trim(),
          birth_year: birthYear ? Number(birthYear) : null,
          accepted_terms_at: new Date().toISOString(),
          privacy_acknowledged_at: new Date().toISOString(),
          terms_version: '2026-07-22',
          privacy_version: '2026-07-22',
          marketing_consent: marketingConsent,
          marketing_consent_at: marketingConsent ? new Date().toISOString() : null,
        },
      },
    })
    setLoading(false)
    setMessage(error ? error.message : 'Registrazione completata. Controlla la tua email se la conferma è attiva.')
  }

  async function handleForgot(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setLoading(true)
    setMessage('')

    const redirectTo = `${window.location.origin}/app`
    const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo })

    setLoading(false)
    setMessage(error ? error.message : 'Ti abbiamo inviato un link per reimpostare la password. Controlla anche lo spam.')
  }

  async function handleReset(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setMessage('')

    if (password.length < 8) return setMessage('La password deve contenere almeno 8 caratteri.')
    if (password !== confirmPassword) return setMessage('Le password non coincidono.')

    setLoading(true)
    const { error } = await supabase.auth.updateUser({ password })
    setLoading(false)

    if (error) setMessage(error.message)
    else {
      setMessage('Password aggiornata correttamente.')
      onPasswordUpdated?.()
    }
  }

  const title = mode === 'login'
    ? 'Bentornato'
    : mode === 'signup'
      ? 'Crea il tuo account'
      : mode === 'forgot'
        ? 'Recupera la password'
        : 'Scegli una nuova password'

  const subtitle = mode === 'forgot'
    ? 'Inserisci la tua email e riceverai il link di recupero.'
    : mode === 'reset'
      ? 'Inserisci e conferma la nuova password.'
      : 'I dati vengono sincronizzati in modo sicuro tramite Supabase.'

  return (
    <main className="auth-screen grid min-h-screen place-items-center bg-[#070b16] p-6 text-slate-100">
      <div className="auth-card w-full max-w-md rounded-3xl border border-slate-800 bg-slate-900 p-7 shadow-2xl">
        <p className="mb-2 text-sm text-blue-300">Velior</p>
        <h1 className="text-3xl font-semibold">{title}</h1>
        <p className="mt-2 text-slate-300">{subtitle}</p>

        {mode === 'login' && (
          <form key="login-form" id="login-form" action="/auth/login" className="mt-6 space-y-4" method="post" autoComplete="on" onSubmit={handleLogin}>
            <label className="sr-only" htmlFor="login-username">Email</label>
            <input
              className={inputClass}
              id="login-username"
              name="username"
              type="email"
              inputMode="email"
              autoComplete="username"
              autoCapitalize="none"
              autoCorrect="off"
              spellCheck={false}
              placeholder="Email"
              defaultValue={email}
              onInput={(event) => setEmail(event.currentTarget.value)}
              required
            />
            <label className="sr-only" htmlFor="login-password">Password</label>
            <input
              className={inputClass}
              id="login-password"
              name="password"
              type="password"
              autoComplete="current-password"
              placeholder="Password"
              onInput={(event) => setPassword(event.currentTarget.value)}
              required
            />
            <button type="submit" disabled={loading} className="auth-submit w-full rounded-xl bg-blue-400 px-4 py-3 font-semibold text-slate-950 disabled:opacity-50">
              {loading ? 'Attendi…' : 'Accedi'}
            </button>
            {onTryDemo && <>
              <div className="flex items-center gap-3 py-1"><span className="h-px flex-1 bg-white/10" /><span className="text-xs uppercase tracking-wider text-slate-600">oppure</span><span className="h-px flex-1 bg-white/10" /></div>
              <button type="button" onClick={onTryDemo} className="w-full rounded-xl border border-blue-300/25 bg-blue-400/10 px-4 py-3 font-semibold text-blue-200 transition hover:bg-blue-400/15">Prova Velior senza account</button>
              <p className="text-center text-xs leading-5 text-slate-500">Esplora l’app con dati dimostrativi. Non verrà salvato nulla.</p>
            </>}
            {message && <p className="rounded-xl border border-amber-400/20 bg-amber-400/10 p-3 text-sm text-amber-200">{message}</p>}
          </form>
        )}

        {mode === 'signup' && (
          <form key="signup-form" className="mt-6 space-y-4" method="post" autoComplete="on" onSubmit={handleSignup}>
            <div className="grid grid-cols-2 gap-3">
              <input className={inputClass} id="signup-given-name" name="given-name" autoComplete="given-name" placeholder="Nome" value={firstName} onChange={(event) => setFirstName(event.target.value)} required />
              <input className={inputClass} id="signup-family-name" name="family-name" autoComplete="family-name" placeholder="Cognome" value={lastName} onChange={(event) => setLastName(event.target.value)} required />
            </div>
            <input className={inputClass} id="signup-birth-year" name="bday-year" autoComplete="bday-year" type="number" min="1900" max={new Date().getFullYear()} placeholder="Anno di nascita" value={birthYear} onChange={(event) => setBirthYear(event.target.value)} />
            <input className={inputClass} id="signup-email" name="email" autoComplete="email" inputMode="email" type="email" autoCapitalize="none" autoCorrect="off" spellCheck={false} placeholder="Email" value={email} onChange={(event) => setEmail(event.target.value)} required />
            <input className={inputClass} id="signup-new-password" name="new-password" autoComplete="new-password" type="password" placeholder="Password" value={password} onChange={(event) => setPassword(event.target.value)} required />
            <input className={inputClass} id="signup-confirm-password" name="confirm-password" autoComplete="new-password" type="password" placeholder="Conferma password" value={confirmPassword} onChange={(event) => setConfirmPassword(event.target.value)} required />
            <label className="flex items-start gap-3 rounded-xl border border-white/10 bg-white/[0.025] p-3 text-sm leading-5 text-slate-300">
              <input type="checkbox" className="mt-1 h-4 w-4 shrink-0 accent-blue-400" checked={acceptedTerms} onChange={event => setAcceptedTerms(event.target.checked)} required />
              <span>Ho letto e accetto i <a href="/terms" target="_blank" rel="noreferrer" className="font-medium text-blue-300 underline underline-offset-2">Termini di Servizio</a> e l’<a href="/privacy" target="_blank" rel="noreferrer" className="font-medium text-blue-300 underline underline-offset-2">Informativa sulla Privacy</a>. <span className="text-slate-500">Obbligatorio.</span></span>
            </label>
            <label className="flex items-start gap-3 rounded-xl border border-white/10 bg-white/[0.015] p-3 text-sm leading-5 text-slate-400">
              <input type="checkbox" className="mt-1 h-4 w-4 shrink-0 accent-blue-400" checked={marketingConsent} onChange={event => setMarketingConsent(event.target.checked)} />
              <span>Desidero ricevere aggiornamenti, novità e comunicazioni relative a Velior. <span className="text-slate-500">Facoltativo.</span></span>
            </label>
            <p className="px-1 text-xs leading-5 text-slate-500">Puoi revocare in qualsiasi momento il consenso alle comunicazioni facoltative. L’accettazione dei documenti legali è necessaria per creare l’account.</p>
            <button type="submit" disabled={loading || !acceptedTerms} aria-disabled={loading || !acceptedTerms} className="auth-submit w-full rounded-xl bg-blue-400 px-4 py-3 font-semibold text-slate-950 disabled:cursor-not-allowed disabled:opacity-40">
              {loading ? 'Attendi…' : 'Registrati'}
            </button>
            {message && <p className="rounded-xl border border-amber-400/20 bg-amber-400/10 p-3 text-sm text-amber-200">{message}</p>}
          </form>
        )}

        {mode === 'forgot' && (
          <form key="forgot-form" className="mt-6 space-y-4" method="post" autoComplete="on" onSubmit={handleForgot}>
            <input className={inputClass} id="recovery-email" name="email" autoComplete="email" inputMode="email" type="email" autoCapitalize="none" autoCorrect="off" spellCheck={false} placeholder="Email" value={email} onChange={(event) => setEmail(event.target.value)} required />
            <button type="submit" disabled={loading} className="auth-submit w-full rounded-xl bg-blue-400 px-4 py-3 font-semibold text-slate-950 disabled:opacity-50">
              {loading ? 'Attendi…' : 'Invia link di recupero'}
            </button>
            {message && <p className="rounded-xl border border-amber-400/20 bg-amber-400/10 p-3 text-sm text-amber-200">{message}</p>}
          </form>
        )}

        {mode === 'reset' && (
          <form key="reset-form" className="mt-6 space-y-4" method="post" autoComplete="off" onSubmit={handleReset}>
            <input className={inputClass} id="reset-new-password" name="new-password" autoComplete="new-password" type="password" placeholder="Nuova password" value={password} onChange={(event) => setPassword(event.target.value)} required />
            <input className={inputClass} id="reset-confirm-password" name="confirm-password" autoComplete="new-password" type="password" placeholder="Conferma password" value={confirmPassword} onChange={(event) => setConfirmPassword(event.target.value)} required />
            <button type="submit" disabled={loading} className="auth-submit w-full rounded-xl bg-blue-400 px-4 py-3 font-semibold text-slate-950 disabled:opacity-50">
              {loading ? 'Attendi…' : 'Aggiorna password'}
            </button>
            {message && <p className="rounded-xl border border-amber-400/20 bg-amber-400/10 p-3 text-sm text-amber-200">{message}</p>}
          </form>
        )}

        {mode === 'login' && (
          <button type="button" className="mt-4 block text-sm text-blue-300 hover:text-blue-200" onClick={() => switchMode('forgot')}>
            Password dimenticata?
          </button>
        )}

        {mode !== 'reset' && (
          <button type="button" className="mt-5 text-sm text-slate-300 underline" onClick={() => switchMode(mode === 'login' ? 'signup' : 'login')}>
            {mode === 'login' ? 'Non hai un account? Registrati' : 'Torna all’accesso'}
          </button>
        )}
      </div>
    </main>
  )
}
