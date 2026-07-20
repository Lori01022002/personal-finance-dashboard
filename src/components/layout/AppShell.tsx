import { useState, type ReactNode } from 'react'
import {
  BarChart3,
  Bell,
  ChevronDown,
  CircleDollarSign,
  CreditCard,
  FileBarChart,
  Gauge,
  Menu,
  PiggyBank,
  Search,
  Settings,
  Target,
  TrendingUp,
  WalletCards,
  X,
} from 'lucide-react'

const navigation = [
  { label: 'Dashboard', icon: Gauge },
  { label: 'Conti', icon: WalletCards },
  { label: 'Movimenti', icon: CreditCard },
  { label: 'Budget', icon: PiggyBank },
  { label: 'Investimenti', icon: TrendingUp },
  { label: 'Obiettivi', icon: Target },
  { label: 'Report', icon: FileBarChart },
]

function SidebarContent({ active, onNavigate }: { active: string; onNavigate: (value: string) => void }) {
  return (
    <>
      <div className="flex items-center gap-3 px-3 py-2">
        <div className="grid h-10 w-10 place-items-center rounded-2xl bg-emerald-400 text-slate-950 shadow-lg shadow-emerald-500/10">
          <CircleDollarSign size={23} strokeWidth={2.2} />
        </div>
        <div>
          <p className="font-semibold tracking-tight text-white">Finance OS</p>
          <p className="text-xs text-slate-500">Personal workspace</p>
        </div>
      </div>

      <nav className="mt-7 space-y-1">
        {navigation.map(({ label, icon: Icon }) => {
          const isActive = active === label
          return (
            <button
              key={label}
              type="button"
              onClick={() => onNavigate(label)}
              className={`group flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm transition ${
                isActive
                  ? 'bg-emerald-400/12 text-emerald-300'
                  : 'text-slate-400 hover:bg-white/[0.04] hover:text-slate-100'
              }`}
            >
              <Icon size={19} strokeWidth={isActive ? 2.2 : 1.8} />
              <span className="font-medium">{label}</span>
              {label !== 'Dashboard' && (
                <span className="ml-auto rounded-full border border-slate-800 px-2 py-0.5 text-[10px] uppercase tracking-wide text-slate-600">Soon</span>
              )}
            </button>
          )
        })}
      </nav>

      <div className="mt-auto border-t border-white/[0.06] pt-5">
        <button type="button" className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm text-slate-400 transition hover:bg-white/[0.04] hover:text-white">
          <Settings size={19} strokeWidth={1.8} />
          <span className="font-medium">Impostazioni</span>
        </button>
        <div className="mt-4 rounded-2xl border border-emerald-400/10 bg-emerald-400/[0.05] p-4">
          <div className="flex items-center gap-2 text-xs font-medium text-emerald-300">
            <BarChart3 size={15} />
            Finance OS v0.3
          </div>
          <p className="mt-2 text-xs leading-5 text-slate-500">Nuova interfaccia responsive. I moduli avanzati arriveranno nelle prossime versioni.</p>
        </div>
      </div>
    </>
  )
}

export function AppShell({
  children,
  userEmail,
  onSignOut,
}: {
  children: ReactNode
  userEmail?: string
  onSignOut: () => void
}) {
  const [mobileOpen, setMobileOpen] = useState(false)
  const [active, setActive] = useState('Dashboard')

  function navigate(label: string) {
    setActive(label)
    setMobileOpen(false)
  }

  return (
    <div className="min-h-screen bg-[#070b16] text-slate-100">
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-72 border-r border-white/[0.06] bg-[#090e1b]/95 p-5 backdrop-blur-xl lg:flex lg:flex-col">
        <SidebarContent active={active} onNavigate={navigate} />
      </aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <button aria-label="Chiudi menu" className="absolute inset-0 bg-black/65" onClick={() => setMobileOpen(false)} />
          <aside className="relative flex h-full w-[86%] max-w-sm flex-col border-r border-white/[0.08] bg-[#090e1b] p-5 shadow-2xl">
            <button type="button" aria-label="Chiudi menu" className="absolute right-4 top-4 rounded-xl border border-white/10 p-2 text-slate-400" onClick={() => setMobileOpen(false)}>
              <X size={20} />
            </button>
            <SidebarContent active={active} onNavigate={navigate} />
          </aside>
        </div>
      )}

      <div className="lg:pl-72">
        <header className="sticky top-0 z-20 border-b border-white/[0.06] bg-[#070b16]/85 backdrop-blur-xl">
          <div className="flex h-20 items-center gap-3 px-4 sm:px-6 xl:px-10">
            <button type="button" aria-label="Apri menu" className="rounded-xl border border-white/[0.08] p-2.5 text-slate-300 lg:hidden" onClick={() => setMobileOpen(true)}>
              <Menu size={20} />
            </button>

            <div className="hidden max-w-md flex-1 items-center gap-3 rounded-xl border border-white/[0.07] bg-white/[0.025] px-3.5 py-2.5 sm:flex">
              <Search size={18} className="text-slate-500" />
              <input aria-label="Cerca" placeholder="Cerca movimenti, conti, categorie…" className="min-w-0 flex-1 border-0 bg-transparent p-0 text-sm text-slate-200 outline-none placeholder:text-slate-600" />
              <span className="rounded-md border border-white/[0.07] px-1.5 py-0.5 text-[10px] text-slate-600">⌘ K</span>
            </div>

            <div className="ml-auto flex items-center gap-2">
              <button type="button" aria-label="Notifiche" className="relative rounded-xl border border-white/[0.07] bg-white/[0.025] p-2.5 text-slate-400 transition hover:text-white">
                <Bell size={19} />
                <span className="absolute right-2 top-2 h-1.5 w-1.5 rounded-full bg-emerald-400" />
              </button>
              <button type="button" onClick={onSignOut} className="flex items-center gap-3 rounded-xl border border-white/[0.07] bg-white/[0.025] px-2.5 py-2 text-left transition hover:bg-white/[0.05]">
                <div className="grid h-8 w-8 place-items-center rounded-lg bg-gradient-to-br from-emerald-300 to-cyan-500 text-xs font-bold text-slate-950">LO</div>
                <div className="hidden min-w-0 md:block">
                  <p className="max-w-44 truncate text-xs font-medium text-white">{userEmail || 'Profilo'}</p>
                  <p className="text-[10px] text-slate-500">Esci dall’account</p>
                </div>
                <ChevronDown size={15} className="hidden text-slate-600 md:block" />
              </button>
            </div>
          </div>
        </header>

        <main className="px-4 py-6 sm:px-6 xl:px-10 xl:py-9">{children}</main>
      </div>
    </div>
  )
}
