import { AlertTriangle, ArrowLeft, ExternalLink, Mic, Music4, Users } from 'lucide-react'
import { toast } from 'sonner'
import { api, errorMessage } from '../api/client'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { ParticipationButtons } from '../components/ParticipationPrompt'
import type { RepertoireItem, ServiceDetail } from '../api/types'
import { useAuth } from '../auth/AuthContext'
import { ActiveBadge, ScaleBadge } from '../components/shared'
import { KeyBadge, KeyPicker } from '../components/KeyPicker'
import { Badge, Card, CardHeader, EmptyState, ErrorState, PageHeader, Spinner } from '../components/ui'
import { linkLabel, serviceTitle, plural } from '../lib/format'
import { useApi } from '../lib/useApi'

/** Detalhes do culto e repertório. Admin vê qualquer culto; músico só os da sua escala publicada. */
export default function ServiceDetailPage({ admin }: { admin?: boolean }) {
  const { id } = useParams()
  const { user } = useAuth()
  const navigate = useNavigate()
  const { data, setData, error, loading, reload } = useApi<ServiceDetail>(admin ? `/api/admin/services/${id}/detail` : `/api/me/services/${id}`)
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
          {data.myParticipation === 'PENDING' && (
            <div className="mb-6 flex flex-wrap items-center gap-4 rounded-2xl bg-amber-50 px-5 py-4 ring-1 ring-amber-200">
              <AlertTriangle className="size-5 shrink-0 text-amber-600" />
              <div className="min-w-56 flex-1">
                <p className="font-bold text-amber-900">Você foi escalado sem ter marcado disponibilidade.</p>
                <p className="text-sm text-amber-800">Confirme se vai participar. Enquanto não confirmar, você não aparece na escala para a equipe.</p>
              </div>
              <ParticipationButtons
                serviceId={data.service.id}
                onAnswered={(detail) => {
                  if (detail) setData(detail)
                  else navigate('/app/escala')
                }}
              />
            </div>
          )}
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
                          {admin && m.participation === 'PENDING' && <Badge tone="amber">Aguardando confirmação</Badge>}
                          {admin && m.participation === 'DECLINED' && <Badge tone="red">Recusou</Badge>}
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

                        </div>
                        <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm">
                          {r.vocalists.length === 0 && (
                            <span className="flex items-center gap-1.5 text-slate-500"><Mic className="size-4 text-gold-500" /> Vocal não definido</span>
                          )}
                          {r.vocalists.map((v) => (
                            <span key={v.id} className={`inline-flex h-8 items-center gap-1.5 rounded-full py-1 pr-3 pl-1 text-sm font-semibold ${v.id === user?.id ? 'bg-navy-900 text-white' : 'bg-white text-slate-700 ring-1 ring-slate-200'}`}>
                              <span className={`grid size-6 place-items-center rounded-full text-xs font-bold ${v.id === user?.id ? 'bg-white/15' : 'bg-navy-50 text-navy-700'}`}>{v.fullName.slice(0, 1)}</span>
                              {v.id === user?.id ? 'Você' : v.fullName.split(' ')[0]}
                            </span>
                          ))}
                          {r.vocalists.length > 0 && (
                            // Um cantor por música; o próprio cantor pode alterar o tom dele.
                            !admin && r.vocalists[0].id === user?.id ? (
                              <MyKey serviceId={data.service.id} item={r} onSaved={setData} />
                            ) : (
                              <span className="inline-flex items-center gap-1.5 rounded-full bg-gold-50 py-1 pr-1.5 pl-3 text-sm font-semibold text-navy-900 ring-1 ring-gold-100">
                                Tom <KeyBadge value={r.key} />
                              </span>
                            )
                          )}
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

/** O cantor altera o tom em que faz a música; vale para esta música em qualquer culto. */
function MyKey({ serviceId, item, onSaved }: { serviceId: number; item: RepertoireItem; onSaved: (d: ServiceDetail) => void }) {
  const save = async (key: string | null) => {
    if (!key) return toast.error('Escolha um tom.')
    try {
      onSaved(await api.put<ServiceDetail>(`/api/me/services/${serviceId}/repertoire/${item.id}/key`, { key }))
      toast.success(`Seu tom em “${item.title}” agora é ${key}.`)
    } catch (err) {
      toast.error(errorMessage(err))
    }
  }
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full bg-gold-50 py-1 pr-1.5 pl-3 text-sm font-semibold text-navy-900 ring-1 ring-gold-100">
      Seu tom <KeyPicker value={item.key} onChange={save} label={`Seu tom em ${item.title}`} />
    </span>
  )
}
