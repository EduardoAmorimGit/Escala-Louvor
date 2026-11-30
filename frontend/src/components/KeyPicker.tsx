import { ChevronDown, X } from 'lucide-react'
import { AnimatePresence, motion } from 'motion/react'
import { useCallback, useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { cx } from './ui'

const NOTES = ['C', 'C#', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B']

function parse(value: string | null | undefined) {
  const v = (value ?? '').trim()
  const minor = v.length > 1 && v.endsWith('m')
  return { note: minor ? v.slice(0, -1) : v, minor }
}

/** Etiqueta do tom (ex.: "D", "F#m"). */
export function KeyBadge({ value, className }: { value: string | null | undefined; className?: string }) {
  return (
    <span
      className={cx(
        'inline-grid h-6 min-w-6 place-items-center rounded-md px-1.5 text-[13px] leading-none font-extrabold',
        value ? 'bg-gradient-to-b from-gold-300 to-gold-400 text-navy-950 shadow-sm shadow-gold-500/30' : 'bg-slate-100 text-slate-400',
        className,
      )}
    >
      {value || '—'}
    </span>
  )
}

/**
 * Tom clicável: abre um seletor com as 12 notas e a opção menor. Ao escolher, chama onChange na hora.
 * onChange(null) remove o tom.
 */
export function KeyPicker({ value, onChange, label, align = 'left', defaultOpen = false, onClose }: { value: string | null | undefined; onChange: (key: string | null) => void; label: string; align?: 'left' | 'right'; defaultOpen?: boolean; onClose?: () => void }) {
  const [open, setOpen] = useState(defaultOpen)
  const current = parse(value)
  const [minor, setMinor] = useState(current.minor)
  const root = useRef<HTMLSpanElement>(null)
  const panel = useRef<HTMLDivElement>(null)
  const [pos, setPos] = useState<{ top: number; left: number } | null>(null)

  const onCloseRef = useRef(onClose)
  onCloseRef.current = onClose
  const close = useCallback(() => {
    setOpen(false)
    onCloseRef.current?.()
  }, [])
  useEffect(() => {
    if (open) setMinor(parse(value).minor)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open])
  useEffect(() => {
    if (!open) return
    // O seletor é desenhado por cima da página (portal), alinhado ao tom clicado.
    const place = () => {
      const r = root.current?.getBoundingClientRect()
      if (!r) return
      const width = 240
      const left = align === 'right' ? r.right - width : r.left
      setPos({ top: r.bottom + 8, left: Math.max(8, Math.min(left, window.innerWidth - width - 8)) })
    }
    place()
    const onDown = (e: MouseEvent) => {
      const t = e.target as Node
      if (!root.current?.contains(t) && !panel.current?.contains(t)) close()
    }
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && close()
    document.addEventListener('mousedown', onDown)
    document.addEventListener('keydown', onKey)
    window.addEventListener('scroll', close, true)
    window.addEventListener('resize', close)
    return () => {
      document.removeEventListener('mousedown', onDown)
      document.removeEventListener('keydown', onKey)
      window.removeEventListener('scroll', close, true)
      window.removeEventListener('resize', close)
    }
  }, [open, close, align])

  const pick = (note: string) => {
    onChange(note + (minor ? 'm' : ''))
    close()
  }

  return (
    <span ref={root} className="relative inline-flex">
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation()
          setOpen((v) => !v)
        }}
        aria-label={label}
        aria-haspopup="dialog"
        aria-expanded={open}
        className={cx(
          'group inline-flex items-center gap-0.5 rounded-md transition-transform active:scale-95',
          !value && 'animate-pulse',
        )}
        title={value ? `Tom ${value} — clique para alterar` : 'Definir tom'}
      >
        <KeyBadge value={value} className="group-hover:ring-2 group-hover:ring-gold-300/60" />
        <ChevronDown className="size-3 opacity-60" aria-hidden />
      </button>
      {createPortal(
      <AnimatePresence>
        {open && pos && (
          <motion.div
            ref={panel}
            role="dialog"
            aria-label={label}
            style={{ position: 'fixed', top: pos.top, left: pos.left }}
            onClick={(e) => e.stopPropagation()}
            initial={{ opacity: 0, y: -4, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -4, scale: 0.96 }}
            transition={{ duration: 0.15 }}
            className={cx('z-[60] w-60 rounded-2xl bg-white p-3 text-slate-700 shadow-(--shadow-pop)', align === 'right' ? 'origin-top-right' : 'origin-top-left')}
          >
            <div className="mb-2.5 grid grid-cols-2 gap-1 rounded-lg bg-slate-100 p-1 text-xs font-bold">
              {[false, true].map((m) => (
                <button
                  key={String(m)}
                  type="button"
                  onClick={() => setMinor(m)}
                  className={cx('rounded-md py-1.5 transition-colors', minor === m ? 'bg-white text-navy-900 shadow-sm' : 'text-slate-500 hover:text-navy-900')}
                >
                  {m ? 'Menor (m)' : 'Maior'}
                </button>
              ))}
            </div>
            <div className="grid grid-cols-4 gap-1.5">
              {NOTES.map((n) => {
                const selected = current.note === n && current.minor === minor
                return (
                  <button
                    key={n}
                    type="button"
                    onClick={() => pick(n)}
                    className={cx(
                      'h-9 rounded-lg text-sm font-bold transition-colors',
                      selected ? 'bg-navy-900 text-white' : 'bg-slate-50 text-navy-900 ring-1 ring-slate-200 ring-inset hover:bg-gold-50 hover:ring-gold-300',
                    )}
                  >
                    {n}
                    {minor ? 'm' : ''}
                  </button>
                )
              })}
            </div>
            {value && (
              <button
                type="button"
                onClick={() => {
                  onChange(null)
                  close()
                }}
                className="mt-2.5 flex w-full items-center justify-center gap-1 rounded-lg py-1.5 text-xs font-semibold text-slate-500 hover:bg-red-50 hover:text-red-700"
              >
                <X className="size-3.5" /> Remover tom
              </button>
            )}
          </motion.div>
        )}
      </AnimatePresence>,
      document.body,
      )}
    </span>
  )
}

/** Cantor com o tom ao lado do nome. Com onKeyChange, o tom é editável. */
export function SingerKeyChip({ name, value, onKeyChange, highlight, align, defaultOpen, onClose }: { name: string; value: string | null | undefined; onKeyChange?: (key: string | null) => void; highlight?: boolean; align?: 'left' | 'right'; defaultOpen?: boolean; onClose?: () => void }) {
  return (
    <span
      className={cx(
        'inline-flex h-9 items-center gap-2 rounded-full py-1 pr-1.5 pl-1 text-sm font-semibold ring-1 ring-inset',
        highlight ? 'bg-navy-900 text-white ring-navy-900' : 'bg-white text-slate-700 ring-slate-200',
      )}
    >
      <span className={cx('grid size-7 place-items-center rounded-full text-xs font-bold', highlight ? 'bg-white/15 text-white' : 'bg-navy-50 text-navy-700')}>{name.slice(0, 1)}</span>
      <span className="max-w-36 truncate">{name}</span>
      {onKeyChange ? <KeyPicker value={value} onChange={onKeyChange} label={`Tom de ${name}`} align={align} defaultOpen={defaultOpen} onClose={onClose} /> : <KeyBadge value={value} />}
    </span>
  )
}
