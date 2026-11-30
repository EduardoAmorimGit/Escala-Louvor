import { CalendarDays, Check, ChevronLeft, ChevronRight, Clock, Mic } from 'lucide-react'
import type { AvailabilityStatus, InstrumentRef, ScaleStatus, Service } from '../api/types'
import { dayNumber, monthLabel, monthShort, shiftMonth, time } from '../lib/format'
import { Badge, Chip, cx } from './ui'

export function MonthPicker({ year, month, onChange }: { year: number; month: number; onChange: (v: { year: number; month: number }) => void }) {
  return (
    <div className="inline-flex items-center rounded-lg bg-white shadow-sm ring-1 ring-inset ring-slate-200">
      <button className="grid size-10 place-items-center rounded-l-lg text-slate-500 hover:bg-slate-50 hover:text-navy-900" onClick={() => onChange(shiftMonth(year, month, -1))} aria-label="Mês anterior">
        <ChevronLeft className="size-4" />
      </button>
      <span className="min-w-40 px-2 text-center text-sm font-semibold text-navy-900">{monthLabel(year, month)}</span>
      <button className="grid size-10 place-items-center rounded-r-lg text-slate-500 hover:bg-slate-50 hover:text-navy-900" onClick={() => onChange(shiftMonth(year, month, 1))} aria-label="Próximo mês">
        <ChevronRight className="size-4" />
      </button>
    </div>
  )
}

/** Bloco de data no estilo "calendário": dia grande + mês. */
export function DateBlock({ date, muted }: { date: string; muted?: boolean }) {
  return (
    <div className={cx('flex size-12 shrink-0 flex-col items-center justify-center rounded-xl', muted ? 'bg-slate-100 text-slate-400' : 'bg-gradient-to-br from-navy-700 to-navy-900 text-white shadow-md shadow-navy-900/20')}>
      <span className="tabular text-lg font-semibold leading-none">{dayNumber(date)}</span>
      <span className={cx('mt-0.5 text-[10px] font-medium uppercase tracking-wider', muted ? 'text-slate-400' : 'text-gold-400')}>{monthShort(date)}</span>
    </div>
  )
}

export function ServiceLine({ service, children }: { service: Service; children?: React.ReactNode }) {
  return (
    <div className="flex items-center gap-3">
      <DateBlock date={service.date} muted={!service.active} />
      <div className="min-w-0 flex-1">
        <p className={cx('truncate font-bold', service.active ? 'text-navy-900' : 'text-slate-400 line-through')}>{service.dayLabel}</p>
        <p className="flex items-center gap-1 text-sm text-slate-500">
          <Clock className="size-3.5" aria-hidden /> {time(service.time)}
          <span className="text-slate-300">·</span>
          <span className="truncate">{service.description}</span>
        </p>
      </div>
      {children}
    </div>
  )
}

export function ScaleBadge({ status }: { status: ScaleStatus }) {
  return status === 'PUBLISHED' ? <Badge tone="green">Publicada</Badge> : <Badge tone="amber">Em organização</Badge>
}

export function ActiveBadge({ active }: { active: boolean }) {
  return active ? <Badge tone="navy">Ativo</Badge> : <Badge tone="red">Desativado</Badge>
}

export function AvailabilityBadge({ status }: { status: AvailabilityStatus }) {
  if (status === 'AVAILABLE') return <Badge tone="green">Disponível</Badge>
  if (status === 'UNAVAILABLE') return <Badge tone="red">Indisponível</Badge>
  return <Badge tone="slate">Não respondeu</Badge>
}

export function SkillTags({ instruments, singsVocal }: { instruments: InstrumentRef[]; singsVocal: boolean }) {
  if (!instruments.length && !singsVocal) return <span className="text-sm text-slate-400">Nenhuma habilidade</span>
  return (
    <div className="flex flex-wrap gap-1">
      {singsVocal && (
        <Badge tone="gold">
          <Mic className="size-3" aria-hidden /> Vocal
        </Badge>
      )}
      {instruments.map((i) => (
        <Badge key={i.id} tone="navy">
          {i.name}
        </Badge>
      ))}
    </div>
  )
}

/** Seleção múltipla de instrumentos + vocal em chips. */
export function SkillsPicker({
  instruments,
  selected,
  onChange,
  singsVocal,
  onVocalChange,
}: {
  instruments: { id: number; name: string }[]
  selected: number[]
  onChange: (ids: number[]) => void
  singsVocal: boolean
  onVocalChange: (v: boolean) => void
}) {
  const toggle = (id: number) => onChange(selected.includes(id) ? selected.filter((x) => x !== id) : [...selected, id])
  return (
    <div className="space-y-4">
      <div>
        <p className="mb-2 text-sm font-medium text-slate-700">Instrumentos que toca</p>
        <div className="flex flex-wrap gap-2">
          {instruments.map((i) => (
            <Chip key={i.id} selected={selected.includes(i.id)} onClick={() => toggle(i.id)}>
              {selected.includes(i.id) && <Check className="size-3.5" aria-hidden />}
              {i.name}
            </Chip>
          ))}
        </div>
      </div>
      <div>
        <p className="mb-2 text-sm font-medium text-slate-700">Participa do vocal?</p>
        <div className="flex gap-2">
          <Chip selected={singsVocal} onClick={() => onVocalChange(true)}>
            <Mic className="size-3.5" aria-hidden /> Sim
          </Chip>
          <Chip selected={!singsVocal} onClick={() => onVocalChange(false)}>
            Não
          </Chip>
        </div>
      </div>
    </div>
  )
}

export function MonthEmpty({ year, month }: { year: number; month: number }) {
  return (
    <div className="flex flex-col items-center px-6 py-12 text-center">
      <div className="mb-3 grid size-11 place-items-center rounded-full bg-navy-50 text-navy-600">
        <CalendarDays className="size-5" />
      </div>
      <p className="font-medium text-navy-900">Sem programação para {monthLabel(year, month)}</p>
      <p className="mt-1 max-w-sm text-sm text-slate-500">Gere a programação do mês na tela de Cultos.</p>
    </div>
  )
}
