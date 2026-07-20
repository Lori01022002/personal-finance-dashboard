import { Pencil, Trash2 } from 'lucide-react'

export function TransactionItem({ icon, title, category, account, date, amount, kind, onEdit, onDelete }: {
  icon: string
  title: string
  category: string
  account: string
  date: string
  amount: string
  kind: 'income' | 'expense'
  onEdit: () => void
  onDelete: () => void
}) {
  return (
    <div className="group flex items-center gap-3 rounded-[20px] border border-transparent px-2 py-3 transition hover:border-white/[0.05] hover:bg-white/[0.025] sm:px-3">
      <div className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-white/[0.045] text-lg ring-1 ring-inset ring-white/[0.04]">{icon}</div>
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-semibold text-white">{title}</p>
        <p className="mt-1 truncate text-xs text-slate-500">{category} · {account} · {date}</p>
      </div>
      <div className="text-right">
        <p className={`text-sm font-semibold ${kind === 'income' ? 'text-emerald-300' : 'text-slate-200'}`}>{kind === 'income' ? '+' : '−'}{amount}</p>
        <div className="mt-1 flex justify-end gap-1 opacity-100 transition sm:opacity-0 sm:group-hover:opacity-100">
          <button type="button" aria-label="Modifica" onClick={onEdit} className="icon-button"><Pencil size={14} /></button>
          <button type="button" aria-label="Elimina" onClick={onDelete} className="icon-button hover:text-rose-300"><Trash2 size={14} /></button>
        </div>
      </div>
    </div>
  )
}
