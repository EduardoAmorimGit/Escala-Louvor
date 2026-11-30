import { animate, motion, useInView, type Variants } from 'motion/react'
import { useEffect, useRef, useState, type ReactNode } from 'react'

export const EASE = [0.22, 1, 0.36, 1] as const

/** Contêiner que revela os filhos em sequência. */
export const staggerContainer: Variants = {
  hidden: {},
  show: { transition: { staggerChildren: 0.04, delayChildren: 0.02 } },
}

export const fadeUpItem: Variants = {
  hidden: { opacity: 0, y: 8 },
  show: { opacity: 1, y: 0, transition: { duration: 0.32, ease: EASE } },
}

export function FadeIn({ children, delay = 0, className, y = 10 }: { children: ReactNode; delay?: number; className?: string; y?: number }) {
  return (
    <motion.div className={className} initial={{ opacity: 0, y }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4, delay, ease: EASE }}>
      {children}
    </motion.div>
  )
}

/** Lista com entrada escalonada; use StaggerItem nos filhos. */
export function StaggerList({ children, className, as = 'ul' }: { children: ReactNode; className?: string; as?: 'ul' | 'ol' | 'div' }) {
  const Comp = as === 'ol' ? motion.ol : as === 'div' ? motion.div : motion.ul
  return (
    <Comp className={className} variants={staggerContainer} initial="hidden" animate="show">
      {children}
    </Comp>
  )
}

export function StaggerItem({ children, className, as = 'li' }: { children: ReactNode; className?: string; as?: 'li' | 'div' }) {
  const Comp = as === 'div' ? motion.div : motion.li
  return (
    <Comp className={className} variants={fadeUpItem}>
      {children}
    </Comp>
  )
}

/** Número que conta até o valor quando aparece na tela. */
export function CountUp({ value }: { value: number }) {
  const ref = useRef<HTMLSpanElement>(null)
  const inView = useInView(ref, { once: true })
  const [display, setDisplay] = useState(0)
  useEffect(() => {
    if (!inView) return
    const controls = animate(0, value, { duration: 0.9, ease: EASE, onUpdate: (v) => setDisplay(Math.round(v)) })
    return () => controls.stop()
  }, [inView, value])
  return <span ref={ref}>{display}</span>
}
