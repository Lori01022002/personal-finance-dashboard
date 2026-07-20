import { ArrowUpRight } from 'lucide-react'

export function FinanceLane({
  label,
  icon,
  amount,
  share,
  detail,
  onClick,
}: {
  label: string
  icon: string
  amount: string
  share: number
  detail?: string
  onClick?: () => void
}) {
  const safeShare = Math.max(0, Math.min(100, share))
  return (
    <button
      type="button"
      onClick={onClick}
      className="group w-full rounded-[22px] border border-white/[0.06] bg-white/[0.025] p-4 text-left transition duration-300 hover:-translate-y-0.5 hover:border-blue-400/20 hover:bg-white/[0.04]"
    >
      <div className="flex items-center gap-3">
        <div className="grid h-10 w-10 shrink-0 place-items-center rounded-2xl bg-blue-400/[0.10] text-lg ring-1 ring-inset ring-blue-300/10">{icon}</div>
        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-white">{label}</p>
              {detail && <p className="mt-0.5 truncate text-xs text-slate-500">{detail}</p>}
            </div>
            <div className="text-right">
              <p className="text-sm font-semibold text-slate-100">{amount}</p>
              <p className="mt-0.5 text-[11px] font-medium text-slate-500">{safeShare.toFixed(0)}%</p>
            </div>
          </div>
          <div className="mt-3 h-2 overflow-hidden rounded-full bg-white/[0.055]">
            <div
              className="lane-fill h-full rounded-full bg-gradient-to-r from-blue-500 via-blue-400 to-cyan-300 shadow-[0_0_18px_rgba(96,165,250,0.22)]"
              style={{ '--lane-width': `${safeShare}%` } as React.CSSProperties}
            />
          </div>
        </div>
        <ArrowUpRight size={16} className="shrink-0 text-slate-700 transition group-hover:text-blue-300" />
      </div>
    </button>
  )
}
