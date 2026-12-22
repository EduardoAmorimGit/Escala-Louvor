import {
  CalendarCheck2, CalendarDays, ClipboardList, Guitar, KeyRound, LayoutDashboard, LogOut, Menu, Music4, Sparkles, UserRound, Users, X, type LucideIcon,
} from 'lucide-react'
import { AnimatePresence, motion } from 'motion/react'
import { useEffect, useState } from 'react'
import { NavLink, useLocation, useOutlet } from 'react-router-dom'
import { useAuth } from '../auth/AuthContext'
import { useBand } from '../auth/BandContext'
import { BrandMark } from '../components/BrandMark'
import { EASE } from '../components/motion'
import { ChangePasswordForm } from '../components/ChangePasswordForm'
import { cx, Modal } from '../components/ui'

interface NavItem {
  to: string
  label: string
  icon: LucideIcon
  end?: boolean
}

const ADMIN_NAV: { section: string; items: NavItem[] }[] = [
  {
    section: 'Geral',
    items: [
      { to: '/admin', label: 'Painel', icon: LayoutDashboard, end: true },
      { to: '/admin/banda', label: 'Minha banda', icon: Sparkles },
    ],
  },
  {
    section: 'Equipe',
    items: [
      { to: '/admin/musicos', label: 'Músicos', icon: Users },
      { to: '/admin/instrumentos', label: 'Instrumentos', icon: Guitar },
    ],
  },
  {
    section: 'Programação',
    items: [
      { to: '/admin/cultos', label: 'Cultos do mês', icon: CalendarDays },
      { to: '/admin/disponibilidades', label: 'Disponibilidades', icon: CalendarCheck2 },
      { to: '/admin/escalas', label: 'Escala e repertório', icon: ClipboardList },
    ],
  },
  {
    section: 'Música',
    items: [
      { to: '/admin/musicas', label: 'Banco de músicas', icon: Music4 },
    ],
  },
]

const MUSICIAN_NAV: { section: string; items: NavItem[] }[] = [
  {
    section: 'Minha área',
    items: [
      { to: '/app', label: 'Início', icon: LayoutDashboard, end: true },
      { to: '/app/disponibilidade', label: 'Minha disponibilidade', icon: CalendarCheck2 },
      { to: '/app/escala', label: 'Minha escala', icon: ClipboardList },
      { to: '/app/cadastro', label: 'Meu cadastro', icon: UserRound },
    ],
  },
]

function Brand() {
  const { name } = useBand()
  return (
    <div className="flex items-center gap-3">
      <BrandMark className="size-10 shrink-0" />
      <div className="min-w-0 leading-tight">
        <p className="line-clamp-2 text-[15px] leading-snug font-extrabold text-white" title={name ?? undefined}>{name ?? 'Escala de Louvor'}</p>
        <p className="truncate text-[11px] font-semibold tracking-[0.14em] text-gold-300/80 uppercase">{name ? 'Ministério de louvor' : 'Ministério de música'}</p>
      </div>
    </div>
  )
}

export function AppLayout() {
  const { user, logout } = useAuth()
  const [open, setOpen] = useState(false)
  const [passwordOpen, setPasswordOpen] = useState(false)
  const location = useLocation()
  const outlet = useOutlet()
  const nav = user?.role === 'ADMIN' ? ADMIN_NAV : MUSICIAN_NAV

  useEffect(() => setOpen(false), [location.pathname])
  // Com o menu rolado (tela baixa), o item da página atual continua visível.
  useEffect(() => {
    document.querySelectorAll('nav[aria-label="Navegação principal"] [aria-current="page"]').forEach((el) => el.scrollIntoView({ block: 'nearest' }))
  }, [location.pathname])

  const sidebar = (layoutKey: string) => (
    <div className="relative flex h-full flex-col overflow-hidden bg-navy-900 px-4 py-5 short:py-3">
      <div aria-hidden className="pointer-events-none absolute -top-24 -right-24 size-64 rounded-full bg-gold-400/10 blur-3xl" />
      <div aria-hidden className="pointer-events-none absolute -bottom-32 -left-20 size-72 rounded-full bg-navy-500/20 blur-3xl" />
      <div className="relative px-2">
        <Brand />
      </div>
      <nav className="scrollbar-dark relative mt-8 min-h-0 flex-1 space-y-6 overflow-y-auto short:mt-4 short:space-y-3" aria-label="Navegação principal">
        {nav.map((group) => (
          <div key={group.section}>
            <p className="mb-2 px-3 text-[11px] font-bold tracking-[0.14em] text-navy-100/35 uppercase short:mb-1">{group.section}</p>
            <ul className="space-y-0.5">
              {group.items.map((item) => (
                <li key={item.to}>
                  <NavLink to={item.to} end={item.end} className="group relative flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold short:py-1.5">
                    {({ isActive }) => (
                      <>
                        {isActive && (
                          <motion.span
                            layoutId={`nav-active-${layoutKey}`}
                            className="absolute inset-0 rounded-xl bg-white/[0.09] ring-1 ring-white/10"
                            transition={{ type: 'spring', stiffness: 420, damping: 36 }}
                          >
                            <span className="absolute top-1/2 left-0 h-5 w-[3px] -translate-y-1/2 rounded-r-full bg-gold-400" />
                          </motion.span>
                        )}
                        <item.icon className={cx('relative size-[18px] shrink-0 transition-colors', isActive ? 'text-gold-300' : 'text-navy-100/55 group-hover:text-white')} aria-hidden />
                        <span className={cx('relative transition-colors', isActive ? 'text-white' : 'text-navy-100/70 group-hover:text-white')}>{item.label}</span>
                      </>
                    )}
                  </NavLink>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </nav>
      <div className="relative mt-4 border-t border-white/10 pt-4 short:mt-2 short:pt-2">
        <div className="flex items-center gap-3 px-2">
          <div className="grid size-9 shrink-0 place-items-center rounded-full bg-gradient-to-br from-navy-500 to-navy-700 text-sm font-bold text-white ring-2 ring-white/10">
            {user?.fullName.slice(0, 1)}
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold text-white">{user?.fullName}</p>
            <p className="truncate text-xs text-navy-100/50">{user?.role === 'ADMIN' ? 'Líder de louvor' : 'Músico'}</p>
          </div>
          {user?.role === 'ADMIN' && (
            <button onClick={() => setPasswordOpen(true)} className="rounded-lg p-2 text-navy-100/60 transition-colors hover:bg-white/10 hover:text-white" aria-label="Alterar senha" title="Alterar senha">
              <KeyRound className="size-4" />
            </button>
          )}
          <button onClick={logout} className="rounded-lg p-2 text-navy-100/60 transition-colors hover:bg-white/10 hover:text-white" aria-label="Sair" title="Sair">
            <LogOut className="size-4" />
          </button>
        </div>
      </div>
    </div>
  )

  return (
    <div className="min-h-dvh">
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-[17rem] lg:block">{sidebar('desktop')}</aside>

      <AnimatePresence>
        {open && (
          <div className="fixed inset-0 z-40 lg:hidden">
            <motion.div className="absolute inset-0 bg-navy-950/50 backdrop-blur-sm" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setOpen(false)} />
            <motion.div className="absolute inset-y-0 left-0 w-72 shadow-2xl" initial={{ x: '-100%' }} animate={{ x: 0 }} exit={{ x: '-100%' }} transition={{ duration: 0.32, ease: EASE }}>
              {sidebar('mobile')}
            </motion.div>
            <motion.button
              initial={{ opacity: 0, scale: 0.8 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.8 }}
              onClick={() => setOpen(false)}
              className="absolute top-4 left-[19rem] rounded-full bg-white/15 p-2 text-white backdrop-blur"
              aria-label="Fechar menu"
            >
              <X className="size-5" />
            </motion.button>
          </div>
        )}
      </AnimatePresence>

      <div className="lg:pl-[17rem]">
        <header className="sticky top-0 z-20 flex h-14 items-center gap-3 border-b border-slate-200/70 bg-white/80 px-4 backdrop-blur-lg lg:hidden">
          <button onClick={() => setOpen(true)} className="rounded-lg p-2 text-navy-900 transition-colors hover:bg-slate-100" aria-label="Abrir menu">
            <Menu className="size-5" />
          </button>
          <MobileTitle />
        </header>
        <main className="mx-auto max-w-6xl px-4 py-6 sm:px-6 lg:px-10 lg:py-10">
          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={location.pathname}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.22, ease: EASE }}
            >
              {outlet}
            </motion.div>
          </AnimatePresence>
        </main>
      </div>
      <Modal open={passwordOpen} onClose={() => setPasswordOpen(false)} title="Alterar minha senha">
        <ChangePasswordForm onDone={() => setPasswordOpen(false)} />
      </Modal>
    </div>
  )
}

function MobileTitle() {
  const { name } = useBand()
  return <p className="truncate font-extrabold text-navy-900">{name ?? 'Escala de Louvor'}</p>
}
