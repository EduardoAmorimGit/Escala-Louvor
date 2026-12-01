import { ArrowRight, ClipboardList, Music4, Users } from 'lucide-react'
import { Link } from 'react-router-dom'
import type { MyScaleEntry } from '../../api/types'
import { ServiceLine } from '../../components/shared'
import { Badge, Card, EmptyState, ErrorState, PageHeader, Spinner } from '../../components/ui'
import { plural } from '../../lib/format'
import { useApi } from '../../lib/useApi'

export default function MyScale() {
  const { data, error, loading, reload } = useApi<MyScaleEntry[]>('/api/me/scales')
  return (
    <>
      <PageHeader title="Minha escala" description="Próximos cultos em que você foi escalado, com equipe e repertório." />
      {loading && !data ? (
        <Spinner />
      ) : error ? (
        <ErrorState message={error} onRetry={reload} />
      ) : !data?.length ? (
        <Card>
          <EmptyState icon={<ClipboardList className="size-5" />} title="Você ainda não foi escalado" description="As escalas aparecem aqui assim que o líder de louvor as publica." />
        </Card>
      ) : (
        <div className="stagger grid gap-4 sm:grid-cols-2">
          {data.map((e) => (
            <Link key={e.service.id} to={`/app/cultos/${e.service.id}`} className="group">
              <Card interactive className="h-full p-5">
                <ServiceLine service={e.service} />
                <div className="mt-4 flex flex-wrap gap-1">
                  {e.myFunctions.map((f) => <Badge key={f} tone="gold">{f}</Badge>)}
                  {e.participation === 'PENDING' && <Badge tone="amber">Confirme sua participação</Badge>}
                </div>
                <div className="mt-4 flex items-center gap-4 border-t border-slate-100 pt-3 text-sm text-slate-500">
                  <span className="flex items-center gap-1.5"><Users className="size-4" /> {plural(e.teamSize, 'integrante', 'integrantes')}</span>
                  <span className="flex items-center gap-1.5"><Music4 className="size-4" /> {plural(e.songCount, 'música', 'músicas')}</span>
                  <ArrowRight className="ml-auto size-4 text-slate-400 transition-transform group-hover:translate-x-0.5" />
                </div>
              </Card>
            </Link>
          ))}
        </div>
      )}
    </>
  )
}
