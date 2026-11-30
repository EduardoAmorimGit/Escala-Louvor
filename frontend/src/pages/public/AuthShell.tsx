import { Music4 } from 'lucide-react'
import type { ReactNode } from 'react'

export function AuthShell({ title, subtitle, children }: { title: string; subtitle: string; children: ReactNode }) {
  return (
    <div className="grid min-h-dvh lg:grid-cols-[1.05fr_1fr]">
      <div className="relative hidden overflow-hidden bg-navy-900 lg:block">
        <svg className="absolute inset-0 h-full w-full opacity-[0.07]" aria-hidden>
          <defs>
            <pattern id="staff" width="100%" height="120" patternUnits="userSpaceOnUse">
              {[0, 1, 2, 3, 4].map((i) => (
                <line key={i} x1="0" x2="100%" y1={30 + i * 12} y2={30 + i * 12} stroke="white" strokeWidth="1" />
              ))}
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill="url(#staff)" />
        </svg>
        <div className="relative flex h-full flex-col justify-between p-12">
          <div className="flex items-center gap-2.5">
            <div className="grid size-10 place-items-center rounded-lg bg-gold-400 text-navy-950">
              <Music4 className="size-5" aria-hidden />
            </div>
            <p className="font-display text-lg font-semibold text-white">Escala de Louvor</p>
          </div>
          <div className="max-w-md">
            <p className="font-display text-4xl leading-tight font-medium text-white">
              “Cantai ao Senhor um cântico novo; tocai bem e com júbilo.”
            </p>
            <p className="mt-4 text-sm tracking-wide text-gold-400">Salmos 33:3</p>
          </div>
          <p className="text-sm text-navy-100/50">Disponibilidade, escalas e repertórios do ministério em um só lugar.</p>
        </div>
      </div>
      <div className="flex items-center justify-center px-5 py-10">
        <div className="w-full max-w-sm">
          <div className="mb-8 flex items-center gap-2.5 lg:hidden">
            <div className="grid size-10 place-items-center rounded-lg bg-navy-900 text-gold-400">
              <Music4 className="size-5" aria-hidden />
            </div>
            <p className="font-display text-lg font-semibold text-navy-900">Escala de Louvor</p>
          </div>
          <h1 className="font-display text-3xl font-semibold text-navy-900">{title}</h1>
          <p className="mt-1.5 text-sm text-slate-500">{subtitle}</p>
          <div className="mt-8">{children}</div>
        </div>
      </div>
    </div>
  )
}
