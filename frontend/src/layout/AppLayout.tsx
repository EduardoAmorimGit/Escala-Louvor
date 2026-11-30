import {
  CalendarCheck2, CalendarDays, ClipboardList, Guitar, LayoutDashboard, ListMusic, LogOut, Menu, Music4, UserRound, Users, X, type LucideIcon,
} from 'lucide-react'
import { useEffect, useState } from 'react'
import { NavLink, Outlet, useLocation } from 'react-router-dom'
import { useAuth } from '../auth/AuthContext'
import { cx } from '../components/ui'

interface NavItem {
  to: string
  label: string
  icon: LucideIcon
  end?: boolean
}

const ADMIN_NAV: { section: string; items: NavItem[] }[] = [
  { section: 'Geral', items: [{ to: '/admin', label: 'Painel', icon: LayoutDashboard, end: true }] },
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
      { to: '/admin/escalas', label: 'Montar escala', icon: ClipboardList },
    ],
  },
  {
    section: 'Música',
    items: [
      { to: '/admin/musicas', label: 'Banco de músicas', icon: Music4 },
      { to: '/admin/repertorios', label: 'Repertórios', icon: ListMusic },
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

function Logo() {
  return (
    <div className="flex items-center gap-2.5">
      <div className="grid size-9 place-items-center rounded-lg bg-gold-400 text-navy-950">
        <Music4 className="size-5" aria-hidden />
      </div>
      <div className="leading-tight">
        <p className="font-display text-[17px] font-semibold text-white">Escala de Louvor</p>
        <p className="text-[11px] uppercase tracking-[0.14em] text-navy-100/60">Ministério de música</p>
      </div>
    </div>
  )
}

export function AppLayout() {
  const { user, logout } = useAuth()
  const [open, setOpen] = useState(false)
  const location = useLocation()
  const nav = user?.role === 'ADMIN' ? ADMIN_NAV : MUSICIAN_NAV

  useEffect(() => setOpen(false), [location.pathname])

  const sidebar = (
    <div className="flex h-full flex-col bg-navy-900 px-4 py-5">
      <div className="px-2">
        <Logo />
      </div>
      <nav className="mt-8 flex-1 space-y-6 overflow-y-auto" aria-label="Navegação principal">
        {nav.map((group) => (
          <div key={group.section}>
            <p className="mb-2 px-3 text-[11px] font-semibold uppercase tracking-[0.12em] text-navy-100/40">{group.section}</p>
            <ul className="space-y-0.5">
              {group.items.map((item) => (
                <li key={item.to}>
                  <NavLink
                    to={item.to}
                    end={item.end}
                    className={({ isActive }) =>
                      cx(
                        'flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors',
                        isActive ? 'bg-white/10 text-white shadow-[inset_2px_0_0_var(--color-gold-400)]' : 'text-navy-100/70 hover:bg-white/5 hover:text-white',
                      )
                    }
                  >
                    <item.icon className="size-[18px] shrink-0" aria-hidden />
                    {item.label}
                  </NavLink>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </nav>
      <div className="mt-4 border-t border-white/10 pt-4">
        <div className="flex items-center gap-3 px-2">
          <div className="grid size-9 shrink-0 place-items-center rounded-full bg-navy-700 text-sm font-semibold text-white">
            {user?.fullName.slice(0, 1)}
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium text-white">{user?.fullName}</p>
            <p className="truncate text-xs text-navy-100/50">{user?.role === 'ADMIN' ? 'Administrador' : 'Músico'}</p>
          </div>
          <button onClick={logout} className="rounded-md p-2 text-navy-100/60 hover:bg-white/10 hover:text-white" aria-label="Sair" title="Sair">
            <LogOut className="size-4" />
          </button>
        </div>
      </div>
    </div>
  )

  return (
    <div className="min-h-dvh">
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 lg:block">{sidebar}</aside>

      {open && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <div className="absolute inset-0 bg-navy-950/50" onClick={() => setOpen(false)} />
          <div className="absolute inset-y-0 left-0 w-72 shadow-xl">{sidebar}</div>
          <button onClick={() => setOpen(false)} className="absolute top-4 left-[19rem] rounded-full bg-white/10 p-2 text-white" aria-label="Fechar menu">
            <X className="size-5" />
          </button>
        </div>
      )}

      <div className="lg:pl-64">
        <header className="sticky top-0 z-20 flex h-14 items-center gap-3 border-b border-slate-200 bg-white/90 px-4 backdrop-blur lg:hidden">
          <button onClick={() => setOpen(true)} className="rounded-md p-2 text-navy-900 hover:bg-slate-100" aria-label="Abrir menu">
            <Menu className="size-5" />
          </button>
          <p className="font-display font-semibold text-navy-900">Escala de Louvor</p>
        </header>
        <main className="mx-auto max-w-6xl px-4 py-6 sm:px-6 lg:px-8 lg:py-10">
          <Outlet />
        </main>
      </div>
    </div>
  )
}
