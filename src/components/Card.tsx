import type { ReactNode } from 'react'

export function Card({ children, className = '' }: { children: ReactNode; className?: string }) {
  return (
    <section className={`rounded-2xl border border-white/[0.07] bg-[#0d1425]/90 p-5 shadow-[0_18px_50px_rgba(0,0,0,0.12)] ${className}`}>
      {children}
    </section>
  )
}
