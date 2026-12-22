import { Compass } from 'lucide-react'
import { Link } from 'react-router-dom'
import { Button } from '../../components/ui'
import { AuthShell } from './AuthShell'

/** Endereço que não existe: explica em vez de redirecionar sem aviso. */
export default function NotFound() {
  return (
    <AuthShell title="Página não encontrada" subtitle="O endereço que você abriu não existe ou foi alterado.">
      <div className="flex gap-3 rounded-2xl bg-navy-50 p-4 text-sm text-navy-800 ring-1 ring-navy-100">
        <Compass className="mt-0.5 size-4 shrink-0" />
        <p>Confira o link ou volte ao início para continuar de onde parou.</p>
      </div>
      <Link to="/" className="mt-6 block"><Button size="lg" className="w-full">Voltar ao início</Button></Link>
    </AuthShell>
  )
}
