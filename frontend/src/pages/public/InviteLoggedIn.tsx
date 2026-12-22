import { UserRound } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import type { AuthUser } from '../../api/types'
import { Button } from '../../components/ui'
import { AuthShell } from './AuthShell'

/** Link de convite aberto por quem já está conectado: pergunta o que fazer. */
export function InviteLoggedIn({ user, home, onLogout }: { user: AuthUser; home: string; onLogout: () => void }) {
  const navigate = useNavigate()
  return (
    <AuthShell title="Convite" subtitle={<>Você já está conectado como <strong className="text-navy-900">{user.fullName}</strong>.</>}>
      <div className="flex gap-3 rounded-2xl bg-navy-50 p-4 text-sm text-navy-800 ring-1 ring-navy-100">
        <UserRound className="mt-0.5 size-4 shrink-0" />
        <p>Para criar outro acesso com este convite, saia desta conta primeiro.</p>
      </div>
      <Button size="lg" className="mt-6 w-full" onClick={() => navigate(home, { replace: true })}>Ir para o painel</Button>
      <Button variant="secondary" className="mt-3 w-full" onClick={onLogout}>Sair e usar o convite</Button>
    </AuthShell>
  )
}
