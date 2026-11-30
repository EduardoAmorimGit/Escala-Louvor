import type { ReactNode } from 'react'
import type { Service } from '../api/types'
import { dayNumber, monthShort, time } from '../lib/format'
import { cx } from './ui'

/** Lista compacta de cultos para escolher um (coluna lateral). */
export function ServiceList({ services, selectedId, onSelect, extra }: { services: Service[]; selectedId: number | null; onSelect: (id: number) => void; extra?: (s: Service) => ReactNode }) {
  return (
    <ul className="stagger max-h-[70vh] divide-y divide-slate-100 overflow-y-auto">
      {services.map((s) => {
        const selected = s.id === selectedId
        return (
          <li key={s.id}>
            <button
              onClick={() => onSelect(s.id)}
              aria-current={selected}
              className={cx('flex w-full items-center gap-3 px-4 py-2.5 text-left transition-colors', selected ? 'bg-navy-50 shadow-[inset_3px_0_0_var(--color-navy-900)]' : 'hover:bg-slate-50', !s.active && 'opacity-60')}
            >
              <div className={cx('flex size-10 shrink-0 flex-col items-center justify-center rounded-md', selected ? 'bg-navy-900 text-white' : 'bg-slate-100 text-navy-900')}>
                <span className="tabular text-sm leading-none font-semibold">{dayNumber(s.date)}</span>
                <span className={cx('text-[9px] font-medium uppercase', selected ? 'text-gold-400' : 'text-slate-500')}>{monthShort(s.date)}</span>
              </div>
              <div className="min-w-0 flex-1">
                <p className={cx('truncate text-sm font-medium', s.active ? 'text-navy-900' : 'text-slate-500 line-through')}>
                  {s.dayLabel} · {time(s.time)}
                </p>
                <div className="mt-0.5 flex flex-wrap gap-1">{extra?.(s)}</div>
              </div>
            </button>
          </li>
        )
      })}
    </ul>
  )
}
