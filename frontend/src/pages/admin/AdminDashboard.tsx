import { ArrowRight, CalendarCheck2, ClipboardList, Sparkles, UserCheck, Users } from 'lucide-react'
import { Link } from 'react-router-dom'
import type { AdminDashboard as Data } from '../../api/types'
import { useBand } from '../../auth/BandContext'
import { Hero } from '../../components/Hero'
import { FadeIn, StaggerItem, StaggerList } from '../../components/motion'
import { ScaleBadge, ServiceLine } from '../../components/shared'
import { Badge, Button, Card, CardHeader, EmptyState, ErrorState, Spinner, Stat } from '../../components/ui'
import { monthLabel, plural } from '../../lib/format'
import { useApi } from '../../lib/useApi'

export default function AdminDashboard() {
  const { data, error, loading, reload } = useApi<Data>('/api/admin/dashboard')
  const band = useBand()
  if (loading && !data) return <Spinner />
  if (error) return <ErrorState message={error} onRetry={reload} />
  if (!data) return null

  return (
    <>
      {band.name ? (
        <Hero eyebrow="Painel do líder de louvor" title={band.name} subtitle="Visão geral da equipe, dos próximos cultos e das escalas.">
          <Link to="/admin/escalas"><Button variant="gold">Montar escala <ArrowRight className="size-4" /></Button></Link>
        </Hero>
      ) : (
        <Hero eyebrow="Bem-vindo" title="Crie a banda da sua igreja" subtitle="Dê um nome à banda e envie o link de convite para os músicos entrarem.">
          <Link to="/admin/banda"><Button variant="gold" size="lg"><Sparkles className="size-4" /> Criar banda</Button></Link>
        </Hero>
      )}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Stat label="Músicos cadastrados" value={data.musiciansTotal} icon={<Users className="size-5" />} />
        <Stat label="Músicos ativos" value={data.musiciansActive} icon={<UserCheck className="size-5" />} tone="green" delay={0.05} />
        <Stat label="Respostas pendentes" value={data.pendingResponses} icon={<CalendarCheck2 className="size-5" />} tone="amber" hint="Músicos sem resposta em algum mês aberto" delay={0.1} />
        <Stat label="Escalas não publicadas" value={data.unpublishedScales} icon={<ClipboardList className="size-5" />} tone="gold" hint="Próximos cultos ativos" delay={0.15} />
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-[1.6fr_1fr]">
        <FadeIn delay={0.15}>
          <Card>
            <CardHeader title="Próximos cultos" action={<Link to="/admin/cultos"><Button size="sm" variant="ghost">Ver todos <ArrowRight className="size-4" /></Button></Link>} />
            {data.upcomingServices.length === 0 ? (
              <EmptyState title="Nenhum culto programado" description="Gere a programação do próximo mês." action={<Link to="/admin/cultos"><Button size="sm">Ir para cultos</Button></Link>} />
            ) : (
              <StaggerList className="divide-y divide-slate-100">
                {data.upcomingServices.map((s) => (
                  <StaggerItem key={s.id}>
                    <Link to={`/admin/escalas?culto=${s.id}&ano=${s.date.slice(0, 4)}&mes=${Number(s.date.slice(5, 7))}`} className="group block px-5 py-3 transition-colors hover:bg-slate-50/80">
                      <ServiceLine service={s}>
                        <div className="flex flex-col items-end gap-1">
                          <ScaleBadge status={s.scaleStatus} />
                          <span className="text-xs text-slate-500">{plural(s.assignmentCount, 'função', 'funções')} · {plural(s.songCount, 'música', 'músicas')}</span>
                        </div>
                        <ArrowRight className="size-4 text-slate-300 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:text-navy-600" />
                      </ServiceLine>
                    </Link>
                  </StaggerItem>
                ))}
              </StaggerList>
            )}
          </Card>
        </FadeIn>
        <FadeIn delay={0.22}>
          <Card>
            <CardHeader title="Disponibilidade aberta" />
            {data.openMonths.length === 0 ? (
              <EmptyState title="Nenhum período aberto" description="Abra o período na tela de cultos do mês." />
            ) : (
              <StaggerList className="divide-y divide-slate-100">
                {data.openMonths.map((m) => (
                  <StaggerItem key={`${m.year}-${m.month}`}>
                    <Link to={`/admin/disponibilidades?ano=${m.year}&mes=${m.month}`} className="flex items-center justify-between px-5 py-3.5 transition-colors hover:bg-slate-50/80">
                      <div>
                        <p className="font-bold text-navy-900">{monthLabel(m.year, m.month)}</p>
                        <p className="text-sm text-slate-500">{m.pendingMusicians === 0 ? 'Todos responderam' : `${m.pendingMusicians} sem resposta`}</p>
                      </div>
                      {m.pendingMusicians > 0 ? <Badge tone="amber">Ver respostas</Badge> : <Badge tone="green">Completo</Badge>}
                    </Link>
                  </StaggerItem>
                ))}
              </StaggerList>
            )}
          </Card>
        </FadeIn>
      </div>
    </>
  )
}
