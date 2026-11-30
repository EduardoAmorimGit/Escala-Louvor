import { motion } from 'motion/react'
import type { ReactNode } from 'react'
import { useBand } from '../../auth/BandContext'
import { EASE } from '../../components/motion'
import { BrandMark } from '../../components/BrandMark'

export function AuthShell({ title, subtitle, children, bandName }: { title: string; subtitle: ReactNode; children: ReactNode; bandName?: string | null }) {
  const band = useBand()
  const name = bandName ?? band.name

  return (
    <div className="grid min-h-dvh lg:grid-cols-[1.1fr_1fr]">
      <div className="relative hidden overflow-hidden bg-gradient-to-br from-navy-800 via-navy-900 to-navy-950 lg:block">
        <div aria-hidden className="staff-lines absolute inset-x-0 top-[38%] h-40" />
        <motion.div aria-hidden className="absolute -top-32 -right-24 size-[28rem] rounded-full bg-gold-400/20 blur-3xl" animate={{ scale: [1, 1.1, 1] }} transition={{ duration: 10, repeat: Infinity, ease: 'easeInOut' }} />
        <div aria-hidden className="absolute -bottom-40 -left-20 size-[26rem] rounded-full bg-navy-500/25 blur-3xl" />
        <div className="relative flex h-full flex-col justify-between p-12">
          <motion.div initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, ease: EASE }} className="flex items-center gap-3">
            <BrandMark className="size-11" />
            <div>
              <p className="text-lg font-extrabold text-white">{name ?? 'Escala de Louvor'}</p>
              <p className="text-[11px] font-bold tracking-[0.16em] text-gold-300/80 uppercase">Ministério de louvor</p>
            </div>
          </motion.div>
          <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7, delay: 0.15, ease: EASE }} className="max-w-md">
            <p className="text-[2.4rem] leading-[1.15] font-extrabold text-white">
              Cantai ao Senhor um cântico novo; <span className="text-gold-300">tocai bem e com júbilo.</span>
            </p>
            <p className="mt-4 text-sm font-semibold tracking-wide text-navy-100/60">Salmos 33:3</p>
          </motion.div>
          <p className="text-sm text-navy-100/50">Disponibilidade, escalas e repertórios do ministério em um só lugar.</p>
        </div>
      </div>
      <div className="flex items-center justify-center px-5 py-10">
        <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.45, ease: EASE }} className="w-full max-w-sm">
          <div className="mb-8 flex items-center gap-3 lg:hidden">
            <BrandMark className="size-11" />
            <p className="text-lg font-extrabold text-navy-900">{name ?? 'Escala de Louvor'}</p>
          </div>
          <h1 className="text-3xl font-extrabold text-navy-900">{title}</h1>
          <div className="mt-1.5 text-[15px] text-slate-500">{subtitle}</div>
          <div className="mt-8">{children}</div>
        </motion.div>
      </div>
    </div>
  )
}
