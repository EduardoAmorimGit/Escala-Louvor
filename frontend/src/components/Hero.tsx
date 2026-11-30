import { motion } from 'motion/react'
import type { ReactNode } from 'react'
import { EASE } from './motion'

/** Banner do painel com o nome da banda. */
export function Hero({ eyebrow, title, subtitle, children }: { eyebrow?: ReactNode; title: ReactNode; subtitle?: ReactNode; children?: ReactNode }) {
  return (
    <motion.section
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, ease: EASE }}
      className="relative mb-7 overflow-hidden rounded-3xl bg-gradient-to-br from-navy-800 via-navy-900 to-navy-950 px-6 py-7 text-white shadow-xl shadow-navy-900/20 sm:px-9 sm:py-9"
    >
      <div aria-hidden className="staff-lines pointer-events-none absolute inset-x-0 top-1/2 h-24 -translate-y-1/2" />
      <motion.div
        aria-hidden
        className="pointer-events-none absolute -top-20 -right-10 size-72 rounded-full bg-gold-400/25 blur-3xl"
        animate={{ scale: [1, 1.12, 1], opacity: [0.7, 1, 0.7] }}
        transition={{ duration: 8, repeat: Infinity, ease: 'easeInOut' }}
      />
      <div aria-hidden className="pointer-events-none absolute -bottom-24 left-1/3 size-72 rounded-full bg-navy-500/30 blur-3xl" />
      <div className="relative flex flex-wrap items-end justify-between gap-6">
        <div className="max-w-2xl">
          {eyebrow && <p className="text-xs font-bold tracking-[0.18em] text-gold-300 uppercase">{eyebrow}</p>}
          <h1 className="mt-2 text-[1.75rem] leading-tight font-extrabold sm:text-4xl">{title}</h1>
          {subtitle && <p className="mt-2 text-[15px] text-navy-100/75">{subtitle}</p>}
        </div>
        {children}
      </div>
    </motion.section>
  )
}
