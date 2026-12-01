import { AnimatePresence, motion } from 'motion/react'
import { useEffect, useLayoutEffect, useRef, useState, type ReactNode, type RefObject } from 'react'
import { createPortal } from 'react-dom'
import { cx } from './ui'

/**
 * Janela flutuante desenhada por cima da página inteira (portal), alinhada ao elemento âncora.
 * Fecha ao clicar fora, com Esc, ao rolar ou ao redimensionar a página — nunca ao tirar o mouse.
 */
export function Popover({
  anchor,
  open,
  onClose,
  children,
  width = 224,
  className,
  role = 'menu',
}: {
  anchor: RefObject<HTMLElement | null>
  open: boolean
  onClose: () => void
  children: ReactNode
  width?: number
  className?: string
  role?: string
}) {
  const panel = useRef<HTMLDivElement>(null)
  const closeRef = useRef(onClose)
  closeRef.current = onClose
  const [pos, setPos] = useState<{ top?: number; bottom?: number; left: number; maxHeight: number } | null>(null)

  useLayoutEffect(() => {
    if (!open) {
      setPos(null)
      return
    }
    const r = anchor.current?.getBoundingClientRect()
    if (!r) return
    const spaceBelow = window.innerHeight - r.bottom - 12
    const spaceAbove = r.top - 12
    const left = Math.max(8, Math.min(r.left, window.innerWidth - width - 8))
    // Abre para cima (colado ao botão) só quando embaixo não cabe e em cima há mais espaço.
    if (spaceBelow < 200 && spaceAbove > spaceBelow) {
      setPos({ bottom: window.innerHeight - r.top + 6, left, maxHeight: Math.min(288, spaceAbove) })
    } else {
      setPos({ top: r.bottom + 6, left, maxHeight: Math.min(288, spaceBelow) })
    }
  }, [open, anchor, width])

  useEffect(() => {
    if (!open) return
    const close = () => closeRef.current()
    const onDown = (e: MouseEvent) => {
      const t = e.target as Node
      if (!panel.current?.contains(t) && !anchor.current?.contains(t)) close()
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
  }, [open, anchor])

  return createPortal(
    <AnimatePresence>
      {open && pos && (
        <motion.div
          ref={panel}
          role={role}
          style={{ position: 'fixed', top: pos.top, bottom: pos.bottom, left: pos.left, width, maxHeight: pos.maxHeight }}
          initial={{ opacity: 0, y: -4, scale: 0.97 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: -4, scale: 0.97 }}
          transition={{ duration: 0.15 }}
          className={cx('z-[60] overflow-y-auto rounded-xl bg-white p-1.5 shadow-(--shadow-pop)', className)}
        >
          {children}
        </motion.div>
      )}
    </AnimatePresence>,
    document.body,
  )
}
