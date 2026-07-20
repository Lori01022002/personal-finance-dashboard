import type { ReactNode } from 'react'

export function QuickStat({ label, value, note, icon, tone = 'neutral' }: { label: string; value: string; note: string; icon: ReactNode; tone?: 'neutral' | 'positive' | 'negative' | 'accent' }) {
  const toneClass = {
    neutral: 'bg-white/[0.04] text-slate-300',
    positive: 'bg-emerald-400/10 text-emerald-300',
    negative: 'bg-rose-400/10 text-rose-300',
    accent: 'bg-blue-400/10 text-blue-300',
  }[tone]
  return (
    <div className="rounded-[22px] border border-white/[0.065] bg-[#0c1425]/82 p-4 shadow-[0_20px_60px_rgba(0,0,0,0.12)] backdrop-blur-xl transition duration-300 hover:-translate-y-0.5 hover:border-white/[0.10] hover:bg-[#0f192d]/88 hover:shadow-[0_24px_80px_rgba(0,0,0,0.18)] sm:p-5">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs font-medium uppercase tracking-[0.16em] text-slate-600">{label}</p>
          <p className="mt-3 text-xl font-semibold tracking-[-0.03em] text-white sm:text-2xl">{value}</p>
          <p className="mt-1.5 text-xs text-slate-500">{note}</p>
        </div>
        <div className={`grid h-9 w-9 place-items-center rounded-2xl ${toneClass}`}>{icon}</div>
      </div>
    </div>
  )
}
