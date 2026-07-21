import type { ReactNode } from 'react'
export function Card({ children, className = '' }: { children: ReactNode; className?: string }) { return <section className={`min-w-0 max-w-full rounded-[24px] border border-white/[0.065] bg-[#0c1425]/82 p-5 shadow-[0_18px_60px_rgba(0,0,0,0.13)] backdrop-blur-xl ${className}`}>{children}</section> }
