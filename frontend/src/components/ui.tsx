import { Loader2, X } from 'lucide-react'
import { AnimatePresence, motion } from 'motion/react'
import { useEffect, useId, useRef, type ButtonHTMLAttributes, type InputHTMLAttributes, type ReactNode, type SelectHTMLAttributes, type TextareaHTMLAttributes } from 'react'
import { createPortal } from 'react-dom'
import { CountUp, EASE } from './motion'

export function cx(...classes: (string | false | null | undefined)[]) {
  return classes.filter(Boolean).join(' ')
}

type Variant = 'primary' | 'secondary' | 'ghost' | 'danger' | 'gold'

const variants: Record<Variant, string> = {
  primary: 'bg-navy-900 text-white shadow-sm shadow-navy-900/20 hover:bg-navy-800 hover:shadow-md hover:shadow-navy-900/25',
  gold: 'bg-gradient-to-b from-gold-300 to-gold-400 text-navy-950 shadow-sm shadow-gold-500/30 hover:from-gold-400 hover:to-gold-500 hover:shadow-md hover:shadow-gold-500/30',
  secondary: 'bg-white text-navy-900 ring-1 ring-inset ring-slate-200 shadow-sm hover:bg-slate-50 hover:ring-slate-300',
  ghost: 'text-slate-600 hover:bg-slate-100 hover:text-navy-900',
  danger: 'bg-white text-red-700 ring-1 ring-inset ring-red-200 hover:bg-red-50',
}

export function Button({
  variant = 'primary',
  size = 'md',
  loading,
  className,
  children,
  disabled,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant; size?: 'sm' | 'md' | 'lg'; loading?: boolean }) {
  return (
    <button
      {...props}
      disabled={disabled || loading}
      className={cx(
        'inline-flex items-center justify-center gap-2 rounded-xl font-semibold whitespace-nowrap transition-[background-color,box-shadow,color,transform] duration-200 ease-out active:scale-[0.97] disabled:pointer-events-none disabled:opacity-55',
        size === 'sm' ? 'h-8 rounded-lg px-3 text-[13px]' : size === 'lg' ? 'h-12 px-6 text-[15px]' : 'h-10 px-4 text-sm',
        variants[variant],
        className,
      )}
    >
      {loading && <Loader2 className="size-4 animate-spin" aria-hidden />}
      {children}
    </button>
  )
}

export function Card({ className, children, interactive }: { className?: string; children: ReactNode; interactive?: boolean }) {
  return (
    <div
      className={cx(
        'rounded-2xl bg-white shadow-(--shadow-card)',
        interactive && 'transition-[box-shadow,transform] duration-300 ease-(--ease-out-soft) hover:-translate-y-0.5 hover:shadow-(--shadow-card-hover)',
        className,
      )}
    >
      {children}
    </div>
  )
}

export function CardHeader({ title, description, action }: { title: ReactNode; description?: ReactNode; action?: ReactNode }) {
  return (
    <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 px-5 py-4">
      <div className="min-w-0">
        <h2 className="text-[15px] font-bold text-navy-900">{title}</h2>
        {description && <p className="mt-0.5 text-sm text-slate-500">{description}</p>}
      </div>
      {action}
    </div>
  )
}

export function PageHeader({ title, description, actions, eyebrow }: { title: string; description?: ReactNode; actions?: ReactNode; eyebrow?: string }) {
  return (
    <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35, ease: EASE }} className="mb-7 flex flex-wrap items-end justify-between gap-4">
      <div>
        {eyebrow && <p className="mb-1 text-xs font-bold tracking-[0.14em] text-gold-600 uppercase">{eyebrow}</p>}
        <h1 className="text-[1.65rem] font-extrabold text-navy-900 sm:text-3xl">{title}</h1>
        {description && <p className="mt-1.5 max-w-2xl text-[15px] text-slate-500">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </motion.div>
  )
}

export function Field({ label, error, hint, children, htmlFor }: { label: string; error?: string; hint?: string; children: ReactNode; htmlFor?: string }) {
  return (
    <div className="space-y-1.5">
      <label htmlFor={htmlFor} className="block text-sm font-semibold text-slate-700">
        {label}
      </label>
      {children}
      <AnimatePresence initial={false}>
        {error ? (
          <motion.p key="e" initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }} className="text-xs font-medium text-red-600">
            {error}
          </motion.p>
        ) : hint ? (
          <p className="text-xs text-slate-500">{hint}</p>
        ) : null}
      </AnimatePresence>
    </div>
  )
}

const inputBase =
  'block w-full rounded-xl border-0 bg-white px-3.5 text-sm text-slate-900 ring-1 ring-inset ring-slate-200 shadow-xs transition-shadow duration-200 placeholder:text-slate-400 hover:ring-slate-300 focus:ring-2 focus:ring-navy-500 focus:outline-none disabled:bg-slate-50'

export function Input({ className, invalid, ...props }: InputHTMLAttributes<HTMLInputElement> & { invalid?: boolean }) {
  return <input {...props} className={cx(inputBase, 'h-11', invalid && 'ring-red-300 hover:ring-red-400', className)} />
}

export function Textarea({ className, ...props }: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea {...props} className={cx(inputBase, 'py-2.5', className)} />
}

export function Select({ className, children, ...props }: SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <select {...props} className={cx(inputBase, 'h-11 cursor-pointer pr-8', className)}>
      {children}
    </select>
  )
}

type Tone = 'navy' | 'gold' | 'green' | 'red' | 'slate' | 'amber'
const tones: Record<Tone, string> = {
  navy: 'bg-navy-50 text-navy-700 ring-navy-100',
  gold: 'bg-gold-50 text-gold-600 ring-gold-100',
  green: 'bg-emerald-50 text-emerald-700 ring-emerald-100',
  red: 'bg-red-50 text-red-700 ring-red-100',
  amber: 'bg-amber-50 text-amber-700 ring-amber-100',
  slate: 'bg-slate-100 text-slate-600 ring-slate-200',
}

export function Badge({ tone = 'slate', children, className }: { tone?: Tone; children: ReactNode; className?: string }) {
  return (
    <span className={cx('inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap ring-1 ring-inset', tones[tone], className)}>
      {children}
    </span>
  )
}

/** Estado de carregamento com esqueleto animado. */
export function Spinner({ rows = 4 }: { label?: string; rows?: number }) {
  return (
    <div className="space-y-3" role="status" aria-label="Carregando">
      <div className="skeleton h-24 w-full rounded-2xl" />
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="flex items-center gap-3 rounded-2xl bg-white p-4 shadow-(--shadow-card)">
          <div className="skeleton size-11 shrink-0 rounded-xl" />
          <div className="flex-1 space-y-2">
            <div className="skeleton h-3.5 w-1/3" />
            <div className="skeleton h-3 w-1/2" />
          </div>
        </div>
      ))}
    </div>
  )
}

export function ErrorState({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <motion.div initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} className="rounded-2xl border border-red-100 bg-red-50 px-5 py-4 text-sm text-red-700">
      <p>{message}</p>
      {onRetry && (
        <button onClick={onRetry} className="mt-2 font-semibold underline underline-offset-2">
          Tentar novamente
        </button>
      )}
    </motion.div>
  )
}

export function EmptyState({ icon, title, description, action }: { icon?: ReactNode; title: string; description?: ReactNode; action?: ReactNode }) {
  return (
    <motion.div initial={{ opacity: 0, scale: 0.98 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 0.3, ease: EASE }} className="flex flex-col items-center px-6 py-12 text-center">
      {icon && <div className="mb-3 grid size-12 place-items-center rounded-2xl bg-gradient-to-br from-navy-50 to-gold-50 text-navy-600 ring-1 ring-navy-100">{icon}</div>}
      <p className="font-bold text-navy-900">{title}</p>
      {description && <p className="mt-1 max-w-sm text-sm text-slate-500">{description}</p>}
      {action && <div className="mt-4">{action}</div>}
    </motion.div>
  )
}

const FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'

export function Modal({ open, onClose, title, children, footer, wide }: { open: boolean; onClose: () => void; title: string; children: ReactNode; footer?: ReactNode; wide?: boolean }) {
  const panel = useRef<HTMLDivElement>(null)
  const closeRef = useRef(onClose)
  closeRef.current = onClose

  useEffect(() => {
    if (!open) return
    const previous = document.activeElement as HTMLElement | null
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeRef.current()
      if (e.key !== 'Tab' || !panel.current) return
      const items = Array.from(panel.current.querySelectorAll<HTMLElement>(FOCUSABLE))
      if (!items.length) return
      const first = items[0]
      const last = items[items.length - 1]
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault()
        last.focus()
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault()
        first.focus()
      }
    }
    window.addEventListener('keydown', onKey)
    const overflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const timer = window.setTimeout(() => {
      const target = panel.current?.querySelector<HTMLElement>('[autofocus], input, select, textarea') ?? panel.current?.querySelector<HTMLElement>(FOCUSABLE)
      target?.focus()
    }, 30)
    return () => {
      window.clearTimeout(timer)
      window.removeEventListener('keydown', onKey)
      document.body.style.overflow = overflow
      previous?.focus?.()
    }
  }, [open])

  return createPortal(
    <AnimatePresence>
      {open && (
        <motion.div
          key="backdrop"
          className="fixed inset-0 z-50 flex items-end justify-center bg-navy-950/45 backdrop-blur-sm sm:items-center sm:p-4"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          onMouseDown={onClose}
        >
          <motion.div
            ref={panel}
            role="dialog"
            aria-modal="true"
            aria-label={title}
            onMouseDown={(e) => e.stopPropagation()}
            initial={{ opacity: 0, y: 24, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 16, scale: 0.98 }}
            transition={{ duration: 0.28, ease: EASE }}
            className={cx('flex max-h-[92vh] w-full flex-col rounded-t-3xl bg-white shadow-(--shadow-pop) sm:rounded-2xl', wide ? 'sm:max-w-2xl' : 'sm:max-w-lg')}
          >
            <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
              <h2 className="text-base font-bold text-navy-900">{title}</h2>
              <button onClick={onClose} className="rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-600" aria-label="Fechar">
                <X className="size-5" />
              </button>
            </div>
            <div className="overflow-y-auto px-5 py-4">{children}</div>
            {footer && <div className="flex justify-end gap-2 border-t border-slate-100 px-5 py-3">{footer}</div>}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body,
  )
}

export function Toggle({ checked, onChange, label, disabled }: { checked: boolean; onChange: (v: boolean) => void; label: string; disabled?: boolean }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className={cx('relative inline-flex h-6 w-11 shrink-0 items-center rounded-full p-0.5 transition-colors duration-300 disabled:opacity-50', checked ? 'justify-end bg-emerald-500' : 'justify-start bg-slate-300')}
    >
      <motion.span layout transition={{ type: 'spring', stiffness: 700, damping: 35 }} className="block size-5 rounded-full bg-white shadow-md" />
    </button>
  )
}

export function Stat({ label, value, icon, tone = 'navy', hint, delay = 0 }: { label: string; value: number; icon: ReactNode; tone?: 'navy' | 'gold' | 'amber' | 'green'; hint?: string; delay?: number }) {
  const iconTone = {
    navy: 'from-navy-600 to-navy-800 text-white shadow-navy-900/25',
    gold: 'from-gold-300 to-gold-500 text-navy-950 shadow-gold-500/30',
    amber: 'from-amber-400 to-orange-500 text-white shadow-orange-500/25',
    green: 'from-emerald-400 to-emerald-600 text-white shadow-emerald-600/25',
  }[tone]
  return (
    <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4, delay, ease: EASE }}>
      <Card interactive className="h-full p-5">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-sm font-medium text-slate-500">{label}</p>
            <p className="tabular mt-1.5 text-[2rem] leading-none font-extrabold text-navy-900">
              <CountUp value={value} />
            </p>
            {hint && <p className="mt-2 text-xs text-slate-500">{hint}</p>}
          </div>
          <div className={cx('grid size-11 place-items-center rounded-xl bg-gradient-to-br shadow-lg', iconTone)}>{icon}</div>
        </div>
      </Card>
    </motion.div>
  )
}

export function Chip({ selected, onClick, children }: { selected: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <motion.button
      type="button"
      onClick={onClick}
      aria-pressed={selected}
      whileTap={{ scale: 0.94 }}
      className={cx(
        'inline-flex h-9 items-center gap-1.5 rounded-full px-3.5 text-sm font-semibold ring-1 ring-inset transition-colors duration-200',
        selected ? 'bg-navy-900 text-white shadow-sm shadow-navy-900/25 ring-navy-900' : 'bg-white text-slate-700 ring-slate-200 hover:bg-slate-50 hover:ring-slate-300',
      )}
    >
      {children}
    </motion.button>
  )
}

/** Abas com indicador que desliza entre as opções. */
/** `wrap`: as abas quebram linha em vez de rolar para o lado quando não cabem. */
export function Tabs<T extends string>({ value, onChange, items, wrap }: { value: T; onChange: (v: T) => void; items: { value: T; label: ReactNode }[]; wrap?: boolean }) {
  const id = useId()
  return (
    <div className={cx('flex gap-1', wrap ? 'flex-wrap' : 'overflow-x-auto')} role="tablist">
      {items.map((item) => {
        const active = item.value === value
        return (
          <button
            key={item.value}
            role="tab"
            aria-selected={active}
            onClick={() => onChange(item.value)}
            className={cx('relative rounded-lg px-3.5 py-2 text-sm font-semibold whitespace-nowrap transition-colors', active ? 'text-navy-900' : 'text-slate-500 hover:text-navy-900')}
          >
            {active && <motion.span layoutId={`tab-${id}`} className="absolute inset-0 rounded-lg bg-navy-50 ring-1 ring-navy-100" transition={{ type: 'spring', stiffness: 500, damping: 40 }} />}
            <span className="relative">{item.label}</span>
          </button>
        )
      })}
    </div>
  )
}
