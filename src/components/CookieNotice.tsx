import { useEffect, useState } from 'react'

const STORAGE_KEY = 'velior_cookie_notice_ack_v1'

export function CookieNotice() {
  const [visible, setVisible] = useState(false)

  useEffect(() => {
    try {
      setVisible(window.localStorage.getItem(STORAGE_KEY) !== 'accepted')
    } catch {
      setVisible(true)
    }
  }, [])

  function acknowledge() {
    try {
      window.localStorage.setItem(STORAGE_KEY, 'accepted')
    } catch {
      // Il banner viene comunque chiuso per la sessione corrente.
    }
    setVisible(false)
  }

  if (!visible) return null

  return (
    <aside className="fixed inset-x-3 bottom-3 z-[100] mx-auto max-w-3xl rounded-2xl border border-white/10 bg-[#0d1322]/95 p-4 text-slate-100 shadow-2xl backdrop-blur sm:bottom-5 sm:flex sm:items-center sm:gap-5 sm:p-5" role="status" aria-label="Informativa sui cookie tecnici">
      <div className="min-w-0 flex-1">
        <p className="text-sm font-semibold text-white">Cookie e tecnologie necessarie</p>
        <p className="mt-1 text-xs leading-5 text-slate-400 sm:text-sm">
          Velior utilizza esclusivamente tecnologie necessarie al funzionamento dell’app, alla gestione della sessione e alla sicurezza dell’account. Non utilizziamo cookie pubblicitari o di profilazione. Leggi la <a href="/cookies" className="font-medium text-blue-300 underline underline-offset-2">Cookie Policy</a>.
        </p>
      </div>
      <button type="button" onClick={acknowledge} className="mt-3 w-full rounded-xl bg-blue-400 px-4 py-2.5 text-sm font-semibold text-slate-950 transition hover:bg-blue-300 sm:mt-0 sm:w-auto sm:shrink-0">
        Continua
      </button>
    </aside>
  )
}
