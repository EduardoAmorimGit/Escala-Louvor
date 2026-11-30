import { ArrowRight, CalendarCheck2, ClipboardList, UserCheck, Users } from 'lucide-react'
import { Link } from 'react-router-dom'
import type { AdminDashboard as Data } from '../../api/types'
import { ScaleBadge, ServiceLine } from '../../components/shared'
import { Badge, Button, Card, CardHeader, EmptyState, ErrorState, PageHeader, Spinner, Stat } from '../../components/ui'
import { monthLabel } from '../../lib/format'
import { useApi } from '../../lib/useApi'

export default function AdminDashboard() {
  const { data, error, loading, reload } = useApi<Data>('/api/admin/dashboard')
  if (loading && !data) return <Spinner />
  if (error) return <ErrorState message={error} onRetry={reload} />
  if (!data) return null

  return (
    <>
      <PageHeader title="Painel administrativo" description="Visão geral da equipe, dos próximos cultos e das escalas." />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Stat label="Músicos cadastrados" value={data.musiciansTotal} icon={<Users className="size-5" />} />
        <Stat label="Músicos ativos" value={data.musiciansActive} icon={<UserCheck className="size-5" />} tone="green" />
        <Stat label="Respostas pendentes" value={data.pendingResponses} icon={<CalendarCheck2 className="size-5" />} tone="amber" hint="Músicos sem resposta nos meses abertos" />
        <Stat label="Escalas não publicadas" value={data.unpublishedScales} icon={<ClipboardList className="size-5" />} tone="gold" hint="Próximos cultos ativos" />
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-[1.6fr_1fr]">
        <Card>
          <CardHeader title="Próximos cultos" action={<Link to="/admin/cultos"><Button size="sm" variant="ghost">Ver todos <ArrowRight className="size-4" /></Button></Link>} />
          {data.upcomingServices.length === 0 ? (
            <EmptyState title="Nenhum culto programado" description="Gere a programação do próximo mês." action={<Link to="/admin/cultos"><Button size="sm">Ir para cultos</Button></Link>} />
          ) : (
            <ul className="divide-y divide-slate-100">
              {data.upcomingServices.map((s) => (
                <li key={s.id}>
                  <Link to={`/admin/escalas?culto=${s.id}`} className="block px-5 py-3 hover:bg-slate-50">
                    <ServiceLine service={s}>
                      <div className="flex flex-col items-end gap-1">
                        <ScaleBadge status={s.scaleStatus} />
                        <span className="text-xs text-slate-500">{s.assignmentCount} funções · {s.songCount} músicas</span>
                      </div>
                    </ServiceLine>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Card>
        <Card className="self-start">
          <CardHeader title="Disponibilidade aberta" />
          {data.openMonths.length === 0 ? (
            <EmptyState title="Nenhum período aberto" description="Abra o período na tela de cultos do mês." />
          ) : (
            <ul className="divide-y divide-slate-100">
              {data.openMonths.map((m) => (
                <li key={`${m.year}-${m.month}`} className="flex items-center justify-between px-5 py-3">
                  <div>
                    <p className="font-medium text-navy-900">{monthLabel(m.year, m.month)}</p>
                    <p className="text-sm text-slate-500">{m.pendingMusicians === 0 ? 'Todos responderam' : `${m.pendingMusicians} sem resposta`}</p>
                  </div>
                  <Link to={`/admin/disponibilidades?ano=${m.year}&mes=${m.month}`}>
                    {m.pendingMusicians > 0 ? <Badge tone="amber">Ver respostas</Badge> : <Badge tone="green">Ver respostas</Badge>}
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>
    </>
  )
}
