import { Music4 } from 'lucide-react'
import { cx } from './ui'

export function BrandMark({ className }: { className?: string }) {
  return (
    <div className={cx('grid place-items-center rounded-xl bg-gradient-to-br from-gold-300 to-gold-500 text-navy-950 shadow-lg shadow-gold-500/25', className)}>
      <Music4 className="size-1/2" aria-hidden />
    </div>
  )
}
