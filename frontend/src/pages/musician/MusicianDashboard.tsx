import { AlertTriangle, ArrowRight, CalendarCheck2, ClipboardList, Info, Music4, Users } from 'lucide-react'
import { Link } from 'react-router-dom'
import type { MusicianDashboard as Data } from '../../api/types'
import { useAuth } from '../../auth/AuthContext'
import { useBand } from '../../auth/BandContext'
import { Hero } from '../../components/Hero'
import { ParticipationButtons } from '../../components/ParticipationPrompt'
import { FadeIn, StaggerItem, StaggerList } from '../../components/motion'
import { ServiceLine } from '../../components/shared'
import { Badge, Button, Card, CardHeader, EmptyState, ErrorState, Spinner, cx } from '../../components/ui'
import { monthLabel, serviceTitle, plural } from '../../lib/format'
import { useApi } from '../../lib/useApi'

export default function MusicianDashboard() {
  const { user } = useAuth()
  const band = useBand()
  const { data, error, loading, reload } = useApi<Data>('/api/me/dashboard')

  if (loading && !data) return <Spinner />
  if (error) return <ErrorState message={error} onRetry={reload} />
  if (!data) return null
  const next = data.nextScale

  return (
    <>
      <Hero eyebrow={band.name ?? 'Escala de Louvor'} title={`Olá, ${user?.fullName.split(' ')[0]}!`} subtitle="Acompanhe suas escalas e informe sua disponibilidade." />

      {data.notices.length > 0 && (
        <StaggerList as="div" className="mb-6 space-y-2">
          {data.notices.map((n, i) => (
            <StaggerItem as="div" key={i}><div className={cx('flex items-start gap-3 rounded-xl px-4 py-3 text-sm', n.level === 'warning' ? 'bg-amber-50 text-amber-800 ring-1 ring-amber-100' : 'bg-navy-50 text-navy-800 ring-1 ring-navy-100')}>
              {n.level === 'warning' ? <AlertTriangle className="mt-0.5 size-4 shrink-0" /> : <Info className="mt-0.5 size-4 shrink-0" />}
              <p className="flex-1">{n.message}</p>
            </div></StaggerItem>
          ))}
        </StaggerList>
      )}

      {data.pendingConfirmations.length > 0 && (
        <FadeIn delay={0.05}>
          <Card className="mb-6 overflow-hidden ring-2 ring-amber-200">
            <CardHeader title="Confirme sua participação" description="Você foi escalado nestes cultos sem ter marcado disponibilidade. Só entra na escala quem confirmar." />
            <ul className="divide-y divide-slate-100">
              {data.pendingConfirmations.map((e) => (
                <li key={e.service.id} className="flex flex-wrap items-center gap-4 px-5 py-4">
                  <div className="min-w-56 flex-1">
                    <ServiceLine service={e.service} />
                    <div className="mt-2 flex flex-wrap gap-1 sm:ml-15">{e.myFunctions.map((f) => <Badge key={f} tone="gold">{f}</Badge>)}</div>
                  </div>
                  <ParticipationButtons serviceId={e.service.id} onAnswered={() => reload()} />
                </li>
              ))}
            </ul>
          </Card>
        </FadeIn>
      )}

      <div className="grid gap-6 lg:grid-cols-[1.4fr_1fr]">
        <FadeIn delay={0.1}><Card className="overflow-hidden">
          <div className="relative overflow-hidden bg-gradient-to-br from-navy-700 to-navy-900 px-6 py-5 text-white"><div aria-hidden className="absolute -top-10 -right-10 size-40 rounded-full bg-gold-400/20 blur-2xl" /><div className="relative">
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-gold-400">Próximo culto escalado</p>
            {next ? (
              <>
                <p className="mt-2 text-2xl font-semibold">{serviceTitle(next.service)}</p>
                <p className="mt-1 text-sm text-navy-100/70">{next.service.description}</p>
              </>
            ) : (
              <p className="mt-2 text-xl font-bold">Nenhuma escala publicada para você ainda.</p>
            )}
          </div></div>
          {next ? (
            <div className="flex flex-wrap items-center gap-x-6 gap-y-3 px-6 py-4">
              <div>
                <p className="text-xs text-slate-500">Sua função</p>
                <div className="mt-1 flex flex-wrap gap-1">
                  {next.myFunctions.map((f) => (
                    <Badge key={f} tone="gold">{f}</Badge>
                  ))}
                </div>
              </div>
              <div className="flex items-center gap-1.5 text-sm text-slate-600"><Users className="size-4 text-slate-400" /> {next.teamSize} na equipe</div>
              <div className="flex items-center gap-1.5 text-sm text-slate-600"><Music4 className="size-4 text-slate-400" /> {plural(next.songCount, 'música', 'músicas')}</div>
              <Link to={`/app/cultos/${next.service.id}`} className="ml-auto">
                <Button size="sm" variant="secondary">Ver repertório <ArrowRight className="size-4" /></Button>
              </Link>
            </div>
          ) : (
            <div className="px-6 py-4 text-sm text-slate-500">Quando o líder de louvor publicar uma escala com você, ela aparecerá aqui.</div>
          )}
        </Card></FadeIn>

        <FadeIn delay={0.18}><Card className="h-full">
          <CardHeader title="Disponibilidade aberta" description="Meses com prazo de preenchimento aberto" />
          {data.openMonths.length === 0 ? (
            <EmptyState icon={<CalendarCheck2 className="size-5" />} title="Nenhum período aberto" description="Avisaremos aqui quando abrir o período do próximo mês." />
          ) : (
            <ul className="stagger divide-y divide-slate-100">
              {data.openMonths.map((m) => (
                <li key={`${m.year}-${m.month}`} className="flex items-center justify-between gap-3 px-5 py-3">
                  <div>
                    <p className="font-medium text-navy-900">{monthLabel(m.year, m.month)}</p>
                    {m.responded ? <Badge tone="green">Respondido</Badge> : <Badge tone="amber">Pendente</Badge>}
                  </div>
                  <Link to={`/app/disponibilidade?ano=${m.year}&mes=${m.month}`}>
                    <Button size="sm" variant={m.responded ? 'secondary' : 'gold'}>{m.responded ? 'Revisar' : 'Responder'}</Button>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Card></FadeIn>
      </div>

      <FadeIn delay={0.25}><Card className="mt-6">
        <CardHeader title="Escalas publicadas" description="Próximos cultos em que você vai servir" />
        {data.publishedScales.length === 0 ? (
          <EmptyState icon={<ClipboardList className="size-5" />} title="Sem escalas publicadas" />
        ) : (
          <ul className="stagger divide-y divide-slate-100">
            {data.publishedScales.map((e) => (
              <li key={e.service.id}>
                <Link to={`/app/cultos/${e.service.id}`} className="block px-5 py-3 hover:bg-slate-50">
                  <ServiceLine service={e.service}>
                    <div className="hidden flex-wrap justify-end gap-1 sm:flex">
                      {e.myFunctions.map((f) => <Badge key={f} tone="gold">{f}</Badge>)}
                    </div>
                    <ArrowRight className="size-4 text-slate-400" />
                  </ServiceLine>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </Card></FadeIn>
    </>
  )
}
