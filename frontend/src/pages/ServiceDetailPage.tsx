import { ArrowLeft, ExternalLink, Mic, Music4, Users } from 'lucide-react'
import { Link, useParams } from 'react-router-dom'
import type { ServiceDetail } from '../api/types'
import { ActiveBadge, ScaleBadge } from '../components/shared'
import { Badge, Card, CardHeader, EmptyState, ErrorState, PageHeader, Spinner } from '../components/ui'
import { linkLabel, serviceTitle, plural } from '../lib/format'
import { useApi } from '../lib/useApi'

/** Detalhes do culto e repertório. Admin vê qualquer culto; músico só os da sua escala publicada. */
export default function ServiceDetailPage({ admin }: { admin?: boolean }) {
  const { id } = useParams()
  const { data, error, loading, reload } = useApi<ServiceDetail>(admin ? `/api/admin/services/${id}/detail` : `/api/me/services/${id}`)
  const back = admin ? '/admin/cultos' : '/app/escala'

  return (
    <>
      <Link to={back} className="mb-4 inline-flex items-center gap-1.5 text-sm font-medium text-slate-500 hover:text-navy-900">
        <ArrowLeft className="size-4" /> Voltar
      </Link>
      {loading && !data ? (
        <Spinner />
      ) : error ? (
        <ErrorState message={error} onRetry={reload} />
      ) : data ? (
        <>
          <PageHeader
            title={serviceTitle(data.service)}
            description={data.service.description + (data.service.notes ? ` · ${data.service.notes}` : '')}
            actions={
              <>
                {admin && <ActiveBadge active={data.service.active} />}
                {admin && <ScaleBadge status={data.service.scaleStatus} />}
                {data.myFunctions.map((f) => <Badge key={f} tone="gold">Você: {f}</Badge>)}
              </>
            }
          />
          <div className="grid gap-6 lg:grid-cols-[1fr_1.6fr]">
            <Card className="self-start">
              <CardHeader title={<span className="flex items-center gap-2"><Users className="size-4 text-navy-600" /> Equipe escalada</span>} />
              {data.team.length === 0 ? (
                <EmptyState title="Nenhum integrante escalado" />
              ) : (
                <ul className="stagger divide-y divide-slate-100">
                  {data.team.map((m) => (
                    <li key={m.userId} className="flex items-center gap-3 px-5 py-3">
                      <div className="grid size-9 shrink-0 place-items-center rounded-full bg-navy-50 text-sm font-semibold text-navy-700">{m.fullName.slice(0, 1)}</div>
                      <div className="min-w-0 flex-1">
                        <p className="truncate font-medium text-slate-800">{m.fullName}</p>
                        <div className="mt-0.5 flex flex-wrap gap-1">
                          {m.functions.map((f) => <Badge key={f.name} tone={f.vocal ? 'gold' : 'navy'}>{f.name}</Badge>)}
                        </div>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </Card>

            <Card>
              <CardHeader title={<span className="flex items-center gap-2"><Music4 className="size-4 text-navy-600" /> Repertório</span>} description={`${plural(data.repertoire.length, 'música', 'músicas')}`} />
              {data.repertoire.length === 0 ? (
                <EmptyState title="Repertório ainda não definido" />
              ) : (
                <ol className="stagger divide-y divide-slate-100">
                  {data.repertoire.map((r) => (
                    <li key={r.id} className="flex gap-4 px-5 py-4">
                      <span className="tabular mt-0.5 w-6 shrink-0 text-xl font-extrabold text-gold-500">{r.position}</span>
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-start justify-between gap-2">
                          <div className="min-w-0">
                            <p className="font-semibold text-navy-900">{r.title}</p>
                            {r.artist && <p className="text-sm text-slate-500">{r.artist}</p>}
                          </div>
                          <div className="flex items-center gap-2">
                            <span className="rounded-md bg-navy-900 px-2.5 py-1 text-sm font-semibold text-white" title="Tom">
                              Tom {r.key ?? '—'}
                            </span>
                          </div>
                        </div>
                        <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm">
                          <span className="flex items-center gap-1.5 text-slate-600">
                            <Mic className="size-4 text-gold-500" />
                            {r.vocalists.length ? r.vocalists.map((v) => v.fullName.split(' ')[0]).join(' e ') : 'Vocal não definido'}
                          </span>
                          {r.link && (
                            <a href={r.link} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 font-medium text-navy-700 hover:underline">
                              <ExternalLink className="size-3.5" /> {linkLabel(r.link)}
                            </a>
                          )}
                        </div>
                        {r.notes && <p className="mt-2 rounded-md bg-slate-50 px-3 py-2 text-sm text-slate-600">{r.notes}</p>}
                      </div>
                    </li>
                  ))}
                </ol>
              )}
            </Card>
          </div>
        </>
      ) : null}
    </>
  )
}
