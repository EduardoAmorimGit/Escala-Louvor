import { CalendarCheck2, Layers, Search } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import type { AvailabilityStatus, MonthAvailabilityOverview, ServiceAvailability } from '../../api/types'
import { ServiceList } from '../../components/ServiceList'
import { AvailabilityBadge, MonthEmpty, MonthPicker, SkillTags } from '../../components/shared'
import { Badge, Button, Card, CardHeader, EmptyState, ErrorState, Input, PageHeader, Select, Spinner, cx } from '../../components/ui'
import { serviceTitle } from '../../lib/format'
import { useApi } from '../../lib/useApi'
import { useMonthParam } from '../../lib/useMonthParam'

export default function AvailabilityPage() {
  const { year, month, setMonth, serviceId, setServiceId } = useMonthParam()
  const overview = useApi<MonthAvailabilityOverview>(`/api/admin/availability/${year}/${month}`)
  const selectedId = serviceId ?? overview.data?.services[0]?.service.id ?? null
  const detail = useApi<ServiceAvailability>(selectedId ? `/api/admin/services/${selectedId}/availability` : null)
  const [tab, setTab] = useState<'skills' | 'people' | 'month'>('skills')

  const counts = useMemo(() => new Map(overview.data?.services.map((s) => [s.service.id, s]) ?? []), [overview.data])

  return (
    <>
      <PageHeader title="Disponibilidades" description="Veja quem pode servir em cada culto, organizado por instrumento e vocal." actions={<MonthPicker year={year} month={month} onChange={setMonth} />} />
      {overview.loading && !overview.data ? (
        <Spinner />
      ) : overview.error ? (
        <ErrorState message={overview.error} onRetry={overview.reload} />
      ) : !overview.data?.generated ? (
        <Card><MonthEmpty year={year} month={month} /></Card>
      ) : (
        <>
          <div className="mb-4 flex flex-wrap items-center gap-2 text-sm">
            {overview.data.availabilityOpen ? <Badge tone="green">Período aberto</Badge> : <Badge tone="slate">Período fechado</Badge>}
            <span className="text-slate-600">
              {overview.data.activeMusicians} músicos ativos ·{' '}
              <span className={overview.data.musiciansPending ? 'font-medium text-amber-700' : ''}>{overview.data.musiciansPending} ainda não responderam</span>
            </span>
          </div>
          <div className="grid gap-6 lg:grid-cols-[300px_1fr]">
            <Card className="self-start overflow-hidden">
              <CardHeader title="Cultos ativos" />
              <ServiceList
                services={overview.data.services.map((s) => s.service)}
                selectedId={selectedId}
                onSelect={(id) => setServiceId(id)}
                extra={(s) => {
                  const c = counts.get(s.id)!
                  return (
                    <>
                      <span className="text-xs font-medium text-emerald-700">{c.availableCount} disp.</span>
                      <span className="text-xs text-slate-400">·</span>
                      <span className="text-xs text-slate-500">{c.pendingCount} pend.</span>
                    </>
                  )
                }}
              />
            </Card>
            <div className="min-w-0">
              {!selectedId ? (
                <Card><EmptyState title="Nenhum culto ativo neste mês" /></Card>
              ) : detail.loading && !detail.data ? (
                <Spinner />
              ) : detail.error ? (
                <ErrorState message={detail.error} onRetry={detail.reload} />
              ) : detail.data ? (
                <ServicePanel data={detail.data} tab={tab} setTab={setTab} overview={overview.data} year={year} month={month} />
              ) : null}
            </div>
          </div>
        </>
      )}
    </>
  )
}

function ServicePanel({ data, tab, setTab, overview, year, month }: { data: ServiceAvailability; tab: 'skills' | 'people' | 'month'; setTab: (t: 'skills' | 'people' | 'month') => void; overview: MonthAvailabilityOverview; year: number; month: number }) {
  const [q, setQ] = useState('')
  const [skill, setSkill] = useState('')
  const [status, setStatus] = useState<'' | AvailabilityStatus>('')

  const people = data.musicians.filter((m) => {
    if (q && !m.fullName.toLowerCase().includes(q.toLowerCase())) return false
    if (status && m.status !== status) return false
    if (skill === 'vocal' && !m.singsVocal) return false
    if (skill && skill !== 'vocal' && !m.instruments.some((i) => String(i.id) === skill)) return false
    return true
  })

  return (
    <Card className="overflow-hidden">
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 px-5 py-4">
        <div>
          <p className="text-xs font-semibold tracking-wider text-gold-600 uppercase">Culto</p>
          <h2 className="font-display text-xl font-semibold text-navy-900">{serviceTitle(data.service)}</h2>
        </div>
        <Link to={`/admin/escalas?ano=${year}&mes=${month}&culto=${data.service.id}`}><Button size="sm">Montar escala</Button></Link>
      </div>
      <div className="grid grid-cols-3 divide-x divide-slate-100 border-b border-slate-100 text-center">
        <div className="py-3"><p className="tabular text-2xl font-semibold text-emerald-700">{data.availableCount}</p><p className="text-xs text-slate-500">Disponíveis</p></div>
        <div className="py-3"><p className="tabular text-2xl font-semibold text-red-700">{data.unavailableCount}</p><p className="text-xs text-slate-500">Indisponíveis</p></div>
        <div className="py-3"><p className="tabular text-2xl font-semibold text-slate-600">{data.pendingCount}</p><p className="text-xs text-slate-500">Não responderam</p></div>
      </div>
      <div className="flex gap-1 border-b border-slate-100 px-3 py-2" role="tablist">
        {([['skills', 'Por instrumento'], ['people', 'Todos os músicos'], ['month', 'Respostas do mês']] as const).map(([key, label]) => (
          <button key={key} role="tab" aria-selected={tab === key} onClick={() => setTab(key)} className={cx('rounded-md px-3 py-1.5 text-sm font-medium', tab === key ? 'bg-navy-50 text-navy-900' : 'text-slate-500 hover:text-navy-900')}>
            {label}
          </button>
        ))}
      </div>

      {tab === 'skills' && (
        <table className="w-full text-sm">
          <thead className="bg-slate-50/70 text-left text-xs font-semibold tracking-wide text-slate-500 uppercase">
            <tr><th className="w-40 px-5 py-2.5">Instrumento</th><th className="px-5 py-2.5">Músicos disponíveis</th></tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {data.availableBySkill.map((g) => (
              <tr key={g.instrumentId}>
                <td className="px-5 py-3 align-top">
                  <span className="font-medium text-navy-900">{g.name}</span>
                  <span className={cx('tabular ml-2 rounded-full px-1.5 py-0.5 text-xs font-semibold', g.musicians.length ? 'bg-emerald-50 text-emerald-700' : 'bg-red-50 text-red-600')}>{g.musicians.length}</span>
                </td>
                <td className="px-5 py-3">
                  {g.musicians.length === 0 ? (
                    <span className="text-slate-400">Ninguém disponível</span>
                  ) : (
                    <div className="flex flex-wrap gap-1.5">
                      {g.musicians.map((m) => {
                        const multi = m.instruments.length + (m.singsVocal ? 1 : 0) > 1
                        return (
                          <span key={m.id} className="inline-flex items-center gap-1 rounded-md bg-slate-100 px-2 py-1 text-slate-700" title={multi ? 'Possui mais de uma habilidade' : undefined}>
                            {m.fullName}
                            {multi && <Layers className="size-3 text-gold-600" aria-label="mais de uma habilidade" />}
                          </span>
                        )
                      })}
                    </div>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}

      {tab === 'people' && (
        <>
          <div className="grid gap-2 border-b border-slate-100 p-3 sm:grid-cols-3">
            <div className="relative">
              <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-slate-400" />
              <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Buscar por nome" className="pl-9" aria-label="Buscar por nome" />
            </div>
            <Select value={skill} onChange={(e) => setSkill(e.target.value)} aria-label="Habilidade">
              <option value="">Todas as habilidades</option>
              <option value="vocal">Vocal</option>
              {data.availableBySkill.filter((g) => g.instrumentId !== 0).map((g) => <option key={g.instrumentId} value={g.instrumentId}>{g.name}</option>)}
            </Select>
            <Select value={status} onChange={(e) => setStatus(e.target.value as AvailabilityStatus | '')} aria-label="Disponibilidade">
              <option value="">Todas as respostas</option>
              <option value="AVAILABLE">Disponíveis</option>
              <option value="UNAVAILABLE">Indisponíveis</option>
              <option value="PENDING">Não responderam</option>
            </Select>
          </div>
          {people.length === 0 ? (
            <EmptyState title="Nenhum músico com esses filtros" />
          ) : (
            <ul className="divide-y divide-slate-100">
              {people.map((m) => (
                <li key={m.id} className="flex flex-wrap items-center gap-3 px-5 py-3">
                  <div className="min-w-40 flex-1">
                    <p className="font-medium text-slate-800">{m.fullName}</p>
                    <div className="mt-1"><SkillTags instruments={m.instruments} singsVocal={m.singsVocal} /></div>
                  </div>
                  <AvailabilityBadge status={m.status} />
                </li>
              ))}
            </ul>
          )}
        </>
      )}

      {tab === 'month' && (
        <ul className="divide-y divide-slate-100">
          {overview.musicians.map((m) => {
            const none = m.availableCount + m.unavailableCount === 0
            return (
              <li key={m.id} className="flex items-center gap-3 px-5 py-3">
                <p className="flex-1 font-medium text-slate-800">{m.fullName}</p>
                {none ? (
                  <Badge tone="amber"><CalendarCheck2 className="size-3" /> Não respondeu</Badge>
                ) : (
                  <span className="text-sm text-slate-600">
                    <span className="font-medium text-emerald-700">{m.availableCount}</span> disponíveis · {m.unavailableCount} indisponíveis
                  </span>
                )}
              </li>
            )
          })}
        </ul>
      )}
    </Card>
  )
}
