import { useEffect, useRef, useState, type ReactNode } from 'react'
import {
  Bell, CalendarDays, ChevronDown, CircleDollarSign, CreditCard, FileBarChart, Gauge, LogOut, Menu,
  PiggyBank, Search, Settings, ShieldCheck, Target, TrendingUp, UserRound, WalletCards, X, Upload,
} from 'lucide-react'

const navigation = [
  { label: 'Panoramica', icon: Gauge, enabled: true },
  { label: 'Conti', icon: WalletCards, enabled: true },
  { label: 'Movimenti', icon: CreditCard, enabled: true },
  { label: 'Calendario', icon: CalendarDays, enabled: true },
  { label: 'Importa', icon: Upload, enabled: true },
  { label: 'Budget', icon: PiggyBank, enabled: true },
  { label: 'Investimenti', icon: TrendingUp, enabled: true },
  { label: 'Obiettivi', icon: Target, enabled: true },
  { label: 'Statistiche', icon: FileBarChart, enabled: true },
]

function SidebarContent({ active, onNavigate }: { active: string; onNavigate: (value: string) => void }) {
  return <>
    <div className="flex items-center gap-3 px-3 py-2"><div className="grid h-10 w-10 place-items-center rounded-2xl bg-blue-400 text-slate-950 shadow-lg shadow-blue-500/10"><CircleDollarSign size={23} strokeWidth={2.2} /></div><div><p className="font-semibold tracking-tight text-white">Finance OS</p><p className="text-xs text-slate-500">Patrimonio personale</p></div></div>
    <nav className="mt-7 space-y-1">
      {navigation.map(({ label, icon: Icon, enabled }) => { const isActive = active === label; return <button key={label} type="button" onClick={() => enabled && onNavigate(label)} className={`group relative flex w-full items-center gap-3 rounded-2xl px-3 py-2.5 text-left text-sm transition ${isActive ? 'bg-blue-400/10 text-blue-200' : enabled ? 'text-slate-400 hover:bg-white/[0.035] hover:text-slate-100' : 'cursor-default text-slate-700'}`}>{isActive && <span className="absolute left-0 h-5 w-0.5 rounded-full bg-blue-300" />}<Icon size={19} strokeWidth={isActive ? 2.2 : 1.8} /><span className="font-medium">{label}</span>{!enabled && <span className="ml-auto rounded-full border border-slate-800 px-2 py-0.5 text-[9px] uppercase tracking-wide text-slate-600">Presto</span>}</button> })}
    </nav>
    <div className="mt-auto border-t border-white/[0.055] pt-5"><button type="button" onClick={() => onNavigate('Impostazioni')} className="flex w-full items-center gap-3 rounded-2xl px-3 py-2.5 text-sm text-slate-400 transition hover:bg-white/[0.035] hover:text-white"><Settings size={19} strokeWidth={1.8} /><span className="font-medium">Impostazioni</span></button><div className="mt-4 rounded-[22px] border border-blue-400/10 bg-blue-400/[0.045] p-4"><div className="text-xs font-medium text-blue-300">Finance OS v2.1</div><p className="mt-2 text-xs leading-5 text-slate-500">Account, recupero password e profilo personale.</p></div></div>
  </>
}

export function AppShell({ children, userEmail, userName, initials = 'FO', onSignOut, onOpenProfile, onOpenSettings, showNotifications = true, search, onSearchChange, active = 'Panoramica', onNavigate }: { children: ReactNode; userEmail?: string; userName?: string; initials?: string; onSignOut: () => void; onOpenProfile: () => void; onOpenSettings: () => void; showNotifications?: boolean; search: string; onSearchChange: (value: string) => void; active?: string; onNavigate?: (value: string) => void }) {
  const [mobileOpen, setMobileOpen] = useState(false)
  const [userMenuOpen, setUserMenuOpen] = useState(false)
  const inputRef = useRef<HTMLInputElement>(null)
  const userMenuRef = useRef<HTMLDivElement>(null)

  useEffect(() => { const handler = (event: KeyboardEvent) => { if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') { event.preventDefault(); inputRef.current?.focus() } }; window.addEventListener('keydown', handler); return () => window.removeEventListener('keydown', handler) }, [])
  useEffect(() => { const handler = (event: MouseEvent) => { if (userMenuRef.current && !userMenuRef.current.contains(event.target as Node)) setUserMenuOpen(false) }; document.addEventListener('mousedown', handler); return () => document.removeEventListener('mousedown', handler) }, [])

  function navigate(label: string) { onNavigate?.(label); setMobileOpen(false); setUserMenuOpen(false) }
  function openProfile() { onOpenProfile(); setUserMenuOpen(false) }
  function openSettings() { onOpenSettings(); setUserMenuOpen(false) }

  return <div className="min-h-screen bg-[#070b16] text-slate-100"><aside className="fixed inset-y-0 left-0 z-30 hidden w-72 border-r border-white/[0.055] bg-[#090e1b]/94 p-5 backdrop-blur-xl lg:flex lg:flex-col"><SidebarContent active={active} onNavigate={navigate} /></aside>{mobileOpen && <div className="fixed inset-0 z-50 lg:hidden"><button aria-label="Chiudi menu" className="absolute inset-0 bg-black/70" onClick={() => setMobileOpen(false)} /><aside className="relative flex h-full w-[86%] max-w-sm flex-col border-r border-white/[0.08] bg-[#090e1b] p-5 shadow-2xl"><button type="button" aria-label="Chiudi menu" className="absolute right-4 top-4 rounded-xl border border-white/10 p-2 text-slate-400" onClick={() => setMobileOpen(false)}><X size={20} /></button><SidebarContent active={active} onNavigate={navigate} /></aside></div>}<div className="lg:pl-72"><header className="sticky top-0 z-20 border-b border-white/[0.055] bg-[#070b16]/82 backdrop-blur-xl"><div className="flex h-20 items-center gap-3 px-4 sm:px-6 xl:px-10"><button type="button" aria-label="Apri menu" className="rounded-xl border border-white/[0.08] p-2.5 text-slate-300 lg:hidden" onClick={() => setMobileOpen(true)}><Menu size={20} /></button><div className="flex max-w-md flex-1 items-center gap-3 rounded-2xl border border-white/[0.065] bg-white/[0.022] px-3.5 py-2.5"><Search size={18} className="text-slate-600" /><input ref={inputRef} aria-label="Cerca" value={search} onChange={e => onSearchChange(e.target.value)} placeholder="Cerca movimenti, conti, categorie…" className="min-w-0 flex-1 border-0 bg-transparent p-0 text-sm text-slate-200 outline-none placeholder:text-slate-700" /><span className="hidden rounded-md border border-white/[0.07] px-1.5 py-0.5 text-[10px] text-slate-600 sm:block">⌘ K</span></div><div className="ml-auto flex items-center gap-2">{showNotifications && <button type="button" aria-label="Notifiche" className="relative rounded-xl border border-white/[0.065] bg-white/[0.022] p-2.5 text-slate-500 transition hover:text-white"><Bell size={19} /></button>}<div className="relative" ref={userMenuRef}><button type="button" onClick={() => setUserMenuOpen(value => !value)} className="flex items-center gap-3 rounded-2xl border border-white/[0.065] bg-white/[0.022] px-2.5 py-2 text-left transition hover:bg-white/[0.045]"><div className="grid h-8 w-8 place-items-center rounded-xl bg-gradient-to-br from-blue-300 to-cyan-400 text-xs font-bold text-slate-950">{initials}</div><div className="hidden min-w-0 md:block"><p className="max-w-44 truncate text-xs font-medium text-white">{userName || userEmail || 'Profilo'}</p><p className="max-w-44 truncate text-[10px] text-slate-500">{userEmail}</p></div><ChevronDown size={15} className="hidden text-slate-600 md:block" /></button>{userMenuOpen && <div className="absolute right-0 mt-2 w-64 overflow-hidden rounded-2xl border border-white/[0.08] bg-[#0d1322] p-2 shadow-2xl"><div className="border-b border-white/[0.06] px-3 py-3"><p className="text-sm font-semibold text-white">{userName || 'Account Finance OS'}</p><p className="mt-0.5 truncate text-xs text-slate-500">{userEmail}</p></div><button onClick={openProfile} className="mt-2 flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm text-slate-300 hover:bg-white/[0.05] hover:text-white"><UserRound size={17} />Profilo e sicurezza</button><button onClick={openSettings} className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm text-slate-300 hover:bg-white/[0.05] hover:text-white"><Settings size={17} />Impostazioni app</button><button onClick={onSignOut} className="mt-1 flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm text-red-300 hover:bg-red-400/10"><LogOut size={17} />Esci</button></div>}</div></div></div></header><main className="px-4 py-6 sm:px-6 xl:px-10 xl:py-9">{children}</main></div></div>
}
