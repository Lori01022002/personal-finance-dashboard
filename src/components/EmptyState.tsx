import { Plus } from 'lucide-react'

export function EmptyState({ title, description }: { title: string; description: string }) {
  return <div className="rounded-[24px] border border-dashed border-white/[0.09] bg-white/[0.018] px-5 py-10 text-center">
    <div className="mx-auto grid h-11 w-11 place-items-center rounded-2xl bg-blue-400/10 text-blue-300"><Plus size={20} /></div>
    <p className="mt-4 text-sm font-semibold text-white">{title}</p>
    <p className="mx-auto mt-2 max-w-sm text-xs leading-5 text-slate-500">{description}</p>
  </div>
}
