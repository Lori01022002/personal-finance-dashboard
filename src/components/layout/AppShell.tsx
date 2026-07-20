import { useEffect, useRef, useState, type ReactNode } from 'react'
import {
  Bell, CalendarDays, ChevronDown, CircleDollarSign, CreditCard, FileBarChart, Gauge, LogOut, Menu,
  PiggyBank, Search, Settings, Target, TrendingUp, UserRound, WalletCards, X, Upload, LifeBuoy, Shield,
  ArrowDownLeft, ArrowUpRight, FolderSearch, Landmark,
} from 'lucide-react'


export type GlobalSearchResult = {
  id: string
  type: 'navigation' | 'transaction' | 'account' | 'category' | 'goal' | 'investment'
  title: string
  subtitle: string
  meta?: string
  kind?: 'income' | 'expense'
}

const searchTypeLabels: Record<GlobalSearchResult['type'], string> = {
  navigation: 'Menu', transaction: 'Movimenti', account: 'Conti', category: 'Categorie', goal: 'Obiettivi', investment: 'Investimenti',
}

function SearchResultIcon({ result }: { result: GlobalSearchResult }) {
  const className = 'h-4 w-4'
  if (result.type === 'navigation') return <Gauge className={`${className} text-blue-300`} />
  if (result.type === 'transaction') return result.kind === 'income' ? <ArrowDownLeft className={`${className} text-emerald-300`} /> : <ArrowUpRight className={`${className} text-rose-300`} />
  if (result.type === 'account') return <Landmark className={`${className} text-blue-300`} />
  if (result.type === 'category') return <FolderSearch className={`${className} text-violet-300`} />
  if (result.type === 'goal') return <Target className={`${className} text-amber-300`} />
  return <TrendingUp className={`${className} text-cyan-300`} />
}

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
    <div className="mt-auto border-t border-white/[0.055] pt-5"><button type="button" onClick={() => onNavigate('Impostazioni')} className="flex w-full items-center gap-3 rounded-2xl px-3 py-2.5 text-sm text-slate-400 transition hover:bg-white/[0.035] hover:text-white"><Settings size={19} strokeWidth={1.8} /><span className="font-medium">Impostazioni</span></button><div className="mt-4 rounded-[22px] border border-blue-400/10 bg-blue-400/[0.045] p-4"><div className="text-xs font-medium text-blue-300">Finance OS v2.3.3</div><p className="mt-2 text-xs leading-5 text-slate-500">Ricerca globale e inserimento rapido dal calendario.</p></div></div>
  </>
}

export function AppShell({ children, userEmail, userName, initials = 'FO', avatarUrl, onSignOut, onOpenProfile, onOpenSettings, showNotifications = true, search, onSearchChange, searchResults = [], onSearchResultSelect, active = 'Panoramica', onNavigate }: { children: ReactNode; userEmail?: string; userName?: string; initials?: string; avatarUrl?: string; onSignOut: () => void; onOpenProfile: () => void; onOpenSettings: () => void; showNotifications?: boolean; search: string; onSearchChange: (value: string) => void; searchResults?: GlobalSearchResult[]; onSearchResultSelect?: (result: GlobalSearchResult) => void; active?: string; onNavigate?: (value: string) => void }) {
  const [mobileOpen, setMobileOpen] = useState(false)
  const [userMenuOpen, setUserMenuOpen] = useState(false)
  const [searchOpen, setSearchOpen] = useState(false)
  const [selectedSearchIndex, setSelectedSearchIndex] = useState(0)
  const inputRef = useRef<HTMLInputElement>(null)
  const userMenuRef = useRef<HTMLDivElement>(null)
  const searchRef = useRef<HTMLDivElement>(null)

  useEffect(() => { const handler = (event: KeyboardEvent) => { if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') { event.preventDefault(); inputRef.current?.focus() } }; window.addEventListener('keydown', handler); return () => window.removeEventListener('keydown', handler) }, [])
  useEffect(() => { const handler = (event: MouseEvent) => { if (userMenuRef.current && !userMenuRef.current.contains(event.target as Node)) setUserMenuOpen(false); if (searchRef.current && !searchRef.current.contains(event.target as Node)) setSearchOpen(false) }; document.addEventListener('mousedown', handler); return () => document.removeEventListener('mousedown', handler) }, [])
  useEffect(() => { setSelectedSearchIndex(0) }, [search, searchResults.length])

  function navigate(label: string) { onNavigate?.(label); setMobileOpen(false); setUserMenuOpen(false) }
  function openProfile() { onOpenProfile(); setUserMenuOpen(false) }
  function openSettings() { onOpenSettings(); setUserMenuOpen(false) }

  return <div className="min-h-screen bg-[#070b16] text-slate-100"><aside className="fixed inset-y-0 left-0 z-30 hidden w-72 border-r border-white/[0.055] bg-[#090e1b]/94 p-5 backdrop-blur-xl lg:flex lg:flex-col"><SidebarContent active={active} onNavigate={navigate} /></aside>{mobileOpen && <div className="fixed inset-0 z-50 lg:hidden"><button aria-label="Chiudi menu" className="absolute inset-0 bg-black/70" onClick={() => setMobileOpen(false)} /><aside className="relative flex h-full w-[86%] max-w-sm flex-col border-r border-white/[0.08] bg-[#090e1b] p-5 shadow-2xl"><button type="button" aria-label="Chiudi menu" className="absolute right-4 top-4 rounded-xl border border-white/10 p-2 text-slate-400" onClick={() => setMobileOpen(false)}><X size={20} /></button><SidebarContent active={active} onNavigate={navigate} /></aside></div>}<div className="lg:pl-72"><header className="sticky top-0 z-[100] border-b border-white/[0.055] bg-[#070b16]/82 backdrop-blur-xl"><div className="flex h-20 items-center gap-3 px-4 sm:px-6 xl:px-10"><button type="button" aria-label="Apri menu" className="rounded-xl border border-white/[0.08] p-2.5 text-slate-300 lg:hidden" onClick={() => setMobileOpen(true)}><Menu size={20} /></button><div ref={searchRef} className="relative max-w-md flex-1"><div className={`flex items-center gap-3 rounded-2xl border bg-white/[0.022] px-3.5 py-2.5 transition ${searchOpen && search.trim() ? 'border-blue-300/25 ring-2 ring-blue-400/5' : 'border-white/[0.065]'}`}><Search size={18} className="text-slate-600" /><input ref={inputRef} aria-label="Cerca" value={search} onFocus={() => setSearchOpen(true)} onChange={e => { onSearchChange(e.target.value); setSearchOpen(true) }} onKeyDown={event => { if (event.key === 'Escape') { setSearchOpen(false); inputRef.current?.blur() } else if (event.key === 'ArrowDown') { event.preventDefault(); setSelectedSearchIndex(index => Math.min(index + 1, searchResults.length - 1)) } else if (event.key === 'ArrowUp') { event.preventDefault(); setSelectedSearchIndex(index => Math.max(index - 1, 0)) } else if (event.key === 'Enter' && searchResults[selectedSearchIndex]) { event.preventDefault(); onSearchResultSelect?.(searchResults[selectedSearchIndex]); setSearchOpen(false) } }} placeholder="Cerca pagine, movimenti, conti…" className="min-w-0 flex-1 border-0 bg-transparent p-0 text-sm text-slate-200 outline-none placeholder:text-slate-700" />{search && <button type="button" aria-label="Cancella ricerca" onClick={() => { onSearchChange(''); inputRef.current?.focus() }} className="rounded-md p-0.5 text-slate-600 hover:text-white"><X size={15} /></button>}<span className="hidden rounded-md border border-white/[0.07] px-1.5 py-0.5 text-[10px] text-slate-600 sm:block">⌘ K</span></div>{searchOpen && search.trim() && <div className="absolute left-0 right-0 top-[calc(100%+10px)] z-[120] max-h-[min(520px,70vh)] overflow-y-auto rounded-[22px] border border-white/[0.12] bg-[#0b1220] p-2 shadow-[0_24px_80px_rgba(0,0,0,0.65)]">{searchResults.length ? <div className="space-y-1">{searchResults.map((result, index) => <button key={`${result.type}-${result.id}`} type="button" onMouseEnter={() => setSelectedSearchIndex(index)} onClick={() => { onSearchResultSelect?.(result); setSearchOpen(false) }} className={`flex w-full items-center gap-3 rounded-2xl px-3 py-3 text-left transition ${selectedSearchIndex === index ? 'bg-blue-400/10' : 'hover:bg-white/[0.045]'}`}><div className="grid h-9 w-9 shrink-0 place-items-center rounded-xl border border-white/[0.06] bg-white/[0.035]"><SearchResultIcon result={result} /></div><div className="min-w-0 flex-1"><div className="flex items-center gap-2"><p className="truncate text-sm font-medium text-slate-100">{result.title}</p><span className="shrink-0 rounded-full bg-white/[0.045] px-2 py-0.5 text-[9px] uppercase tracking-wide text-slate-500">{searchTypeLabels[result.type]}</span></div><p className="mt-0.5 truncate text-xs text-slate-500">{result.subtitle}</p></div>{result.meta && <span className={`shrink-0 text-xs font-medium ${result.kind === 'income' ? 'text-emerald-300' : result.kind === 'expense' ? 'text-rose-300' : 'text-slate-400'}`}>{result.meta}</span>}</button>)}</div> : <div className="px-4 py-8 text-center"><Search size={22} className="mx-auto text-slate-700" /><p className="mt-3 text-sm font-medium text-slate-300">Nessun risultato</p><p className="mt-1 text-xs text-slate-600">Prova con una pagina, un nome, una categoria o un importo.</p></div>}<div className="mt-2 flex items-center justify-between border-t border-white/[0.055] px-3 pt-2 text-[10px] text-slate-600"><span>↑↓ per muoverti · Invio per aprire</span><span>{searchResults.length} risultati</span></div></div>}</div><div className="ml-auto flex items-center gap-2">{showNotifications && <button type="button" aria-label="Notifiche" className="relative rounded-xl border border-white/[0.065] bg-white/[0.022] p-2.5 text-slate-500 transition hover:text-white"><Bell size={19} /></button>}<div className="relative" ref={userMenuRef}><button type="button" onClick={() => setUserMenuOpen(value => !value)} className="flex items-center gap-3 rounded-2xl border border-white/[0.065] bg-white/[0.022] px-2.5 py-2 text-left transition hover:bg-white/[0.045]"><div className="grid h-8 w-8 overflow-hidden place-items-center rounded-xl bg-gradient-to-br from-blue-300 to-cyan-400 text-xs font-bold text-slate-950">{avatarUrl ? <img src={avatarUrl} alt="" className="h-full w-full object-cover" /> : initials}</div><div className="hidden min-w-0 md:block"><p className="max-w-44 truncate text-xs font-medium text-white">{userName || userEmail || 'Profilo'}</p><p className="max-w-44 truncate text-[10px] text-slate-500">{userEmail}</p></div><ChevronDown size={15} className="hidden text-slate-600 md:block" /></button>{userMenuOpen && <div className="absolute right-0 mt-2 w-64 overflow-hidden rounded-2xl border border-white/[0.08] bg-[#0d1322] p-2 shadow-2xl"><div className="border-b border-white/[0.06] px-3 py-3"><p className="text-sm font-semibold text-white">{userName || 'Account Finance OS'}</p><p className="mt-0.5 truncate text-xs text-slate-500">{userEmail}</p></div><button onClick={openProfile} className="mt-2 flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm text-slate-300 hover:bg-white/[0.05] hover:text-white"><UserRound size={17} />Profilo e sicurezza</button><button onClick={openSettings} className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm text-slate-300 hover:bg-white/[0.05] hover:text-white"><Settings size={17} />Impostazioni app</button><button onClick={openSettings} className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm text-slate-300 hover:bg-white/[0.05] hover:text-white"><Shield size={17} />Privacy e dati</button><button onClick={openSettings} className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm text-slate-300 hover:bg-white/[0.05] hover:text-white"><LifeBuoy size={17} />Supporto</button><button onClick={onSignOut} className="mt-1 flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm text-red-300 hover:bg-red-400/10"><LogOut size={17} />Esci</button></div>}</div></div></div></header><main className="px-4 py-6 sm:px-6 xl:px-10 xl:py-9">{children}</main></div></div>
}
