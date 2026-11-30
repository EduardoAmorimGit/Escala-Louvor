import { CalendarPlus, ClipboardList, Eye, ListMusic, Lock, LockOpen, StickyNote } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { toast } from 'sonner'
import { api, errorMessage } from '../../api/client'
import type { GenerateResult, MonthData, Service } from '../../api/types'
import { ActiveBadge, MonthPicker, ScaleBadge, ServiceLine } from '../../components/shared'
import { Badge, Button, Card, EmptyState, ErrorState, Field, Modal, PageHeader, Spinner, Textarea, Toggle, cx } from '../../components/ui'
import { monthLabel, serviceTitle } from '../../lib/format'
import { useApi } from '../../lib/useApi'
import { useMonthParam } from '../../lib/useMonthParam'

type Filter = 'all' | 'active' | 'inactive'

export default function Services() {
  const { year, month, setMonth } = useMonthParam()
  const [filter, setFilter] = useState<Filter>('all')
  const { data, setData, error, loading, reload } = useApi<MonthData>(`/api/admin/months/${year}/${month}`)
  const [generating, setGenerating] = useState(false)
  const [windowSaving, setWindowSaving] = useState(false)
  const [notesFor, setNotesFor] = useState<Service | null>(null)

  const generate = async () => {
    setGenerating(true)
    try {
      const r = await api.post<GenerateResult>(`/api/admin/months/${year}/${month}/generate`)
      setData(r.month)
      toast.success(r.created > 0 ? `${r.created} cultos criados${r.skipped ? ` (${r.skipped} já existiam)` : ''}.` : 'A programação deste mês já estava completa. Nenhum culto duplicado foi criado.')
    } catch (err) {
      toast.error(errorMessage(err))
    } finally {
      setGenerating(false)
    }
  }

  const setWindow = async (open: boolean) => {
    setWindowSaving(true)
    try {
      setData(await api.put<MonthData>(`/api/admin/months/${year}/${month}/availability-window`, { open }))
      toast.success(open ? 'Período de disponibilidade aberto para os músicos.' : 'Período de disponibilidade fechado.')
    } catch (err) {
      toast.error(errorMessage(err))
    } finally {
      setWindowSaving(false)
    }
  }

  const replace = (updated: Service) =>
    setData((d) => {
      if (!d) return d
      const services = d.services.map((s) => (s.id === updated.id ? updated : s))
      const activeCount = services.filter((s) => s.active).length
      return { ...d, services, activeCount, inactiveCount: services.length - activeCount }
    })

  const toggleActive = async (s: Service) => {
    try {
      const updated = await api.patch<Service>(`/api/admin/services/${s.id}`, { active: !s.active })
      replace(updated)
      toast.success(updated.active ? `Culto de ${serviceTitle(s)} reativado.` : `Culto de ${serviceTitle(s)} desativado.`)
    } catch (err) {
      toast.error(errorMessage(err))
    }
  }

  const services = (data?.services ?? []).filter((s) => filter === 'all' || (filter === 'active' ? s.active : !s.active))

  return (
    <>
      <PageHeader
        title="Cultos do mês"
        description="Gere a programação mensal (sábado 18h, domingo 10h e 18h, terça 20h), ative ou desative datas e controle o período de disponibilidade."
        actions={<MonthPicker year={year} month={month} onChange={setMonth} />}
      />

      {loading && !data ? (
        <Spinner />
      ) : error ? (
        <ErrorState message={error} onRetry={reload} />
      ) : data ? (
        <>
          <div className="mb-4 grid gap-4 md:grid-cols-[1fr_auto]">
            <Card className="flex flex-wrap items-center gap-x-6 gap-y-3 px-5 py-4">
              <div>
                <p className="text-xs text-slate-500">Cultos ativos</p>
                <p className="tabular text-xl font-semibold text-navy-900">{data.activeCount}</p>
              </div>
              <div>
                <p className="text-xs text-slate-500">Desativados</p>
                <p className="tabular text-xl font-semibold text-red-700">{data.inactiveCount}</p>
              </div>
              <div className="ml-auto">
                <Button onClick={generate} loading={generating} variant={data.generated ? 'secondary' : 'primary'}>
                  <CalendarPlus className="size-4" /> {data.generated ? 'Completar programação' : `Gerar ${monthLabel(year, month)}`}
                </Button>
              </div>
            </Card>
            <Card className={cx('flex items-center gap-4 px-5 py-4', data.availabilityOpen && 'ring-2 ring-emerald-200')}>
              <div className={cx('grid size-10 place-items-center rounded-lg', data.availabilityOpen ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-500')}>
                {data.availabilityOpen ? <LockOpen className="size-5" /> : <Lock className="size-5" />}
              </div>
              <div className="mr-2">
                <p className="text-sm font-medium text-navy-900">Disponibilidade</p>
                <p className="text-xs text-slate-500">{data.availabilityOpen ? 'Aberta para os músicos' : 'Fechada'}</p>
              </div>
              <Toggle checked={data.availabilityOpen} onChange={setWindow} disabled={!data.generated || windowSaving} label="Abrir ou fechar disponibilidade" />
            </Card>
          </div>

          <Card className="overflow-hidden">
            <div className="flex gap-1 border-b border-slate-100 px-3 py-2" role="tablist">
              {([['all', `Todos (${data.services.length})`], ['active', `Ativos (${data.activeCount})`], ['inactive', `Desativados (${data.inactiveCount})`]] as const).map(([key, label]) => (
                <button key={key} role="tab" aria-selected={filter === key} onClick={() => setFilter(key)} className={cx('rounded-md px-3 py-1.5 text-sm font-medium', filter === key ? 'bg-navy-50 text-navy-900' : 'text-slate-500 hover:text-navy-900')}>
                  {label}
                </button>
              ))}
            </div>
            {!data.generated ? (
              <EmptyState icon={<CalendarPlus className="size-5" />} title={`A programação de ${monthLabel(year, month)} ainda não foi gerada`} description="Clique em gerar para criar automaticamente todos os cultos do mês." />
            ) : services.length === 0 ? (
              <EmptyState title="Nenhum culto neste filtro" />
            ) : (
              <ul className="divide-y divide-slate-100">
                {services.map((s) => (
                  <li key={s.id} className={cx('flex flex-wrap items-center gap-x-4 gap-y-3 px-5 py-3.5', !s.active && 'bg-red-50/30')}>
                    <div className="min-w-56 flex-1">
                      <ServiceLine service={s} />
                      {s.notes && <p className="mt-1.5 ml-15 flex items-start gap-1.5 text-xs text-slate-500"><StickyNote className="mt-px size-3.5 shrink-0" /> {s.notes}</p>}
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <ActiveBadge active={s.active} />
                      {s.active && <ScaleBadge status={s.scaleStatus} />}
                      {(s.assignmentCount > 0 || s.songCount > 0) && <Badge tone="slate">{s.assignmentCount} funções · {s.songCount} músicas</Badge>}
                    </div>
                    <div className="flex items-center gap-1">
                      <Toggle checked={s.active} onChange={() => toggleActive(s)} label={s.active ? 'Desativar culto' : 'Reativar culto'} />
                      <Button size="sm" variant="ghost" onClick={() => setNotesFor(s)} title="Observações"><StickyNote className="size-4" /></Button>
                      <Link to={`/admin/escalas?ano=${year}&mes=${month}&culto=${s.id}`}><Button size="sm" variant="ghost" title="Montar escala" disabled={!s.active}><ClipboardList className="size-4" /></Button></Link>
                      <Link to={`/admin/repertorios?ano=${year}&mes=${month}&culto=${s.id}`}><Button size="sm" variant="ghost" title="Repertório"><ListMusic className="size-4" /></Button></Link>
                      <Link to={`/admin/cultos/${s.id}`}><Button size="sm" variant="ghost" title="Ver detalhes"><Eye className="size-4" /></Button></Link>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </>
      ) : null}

      {notesFor && <NotesModal service={notesFor} onClose={() => setNotesFor(null)} onSaved={(s) => { replace(s); setNotesFor(null) }} />}
    </>
  )
}

function NotesModal({ service, onClose, onSaved }: { service: Service; onClose: () => void; onSaved: (s: Service) => void }) {
  const [description, setDescription] = useState(service.description)
  const [notes, setNotes] = useState(service.notes ?? '')
  const [saving, setSaving] = useState(false)
  const save = async () => {
    if (!description.trim()) return toast.error('A descrição não pode ficar vazia.')
    setSaving(true)
    try {
      onSaved(await api.patch<Service>(`/api/admin/services/${service.id}`, { description: description.trim(), notes }))
      toast.success('Culto atualizado.')
    } catch (err) {
      toast.error(errorMessage(err))
    } finally {
      setSaving(false)
    }
  }
  return (
    <Modal open onClose={onClose} title={serviceTitle(service)} footer={<><Button variant="secondary" onClick={onClose}>Cancelar</Button><Button onClick={save} loading={saving}>Salvar</Button></>}>
      <div className="space-y-4">
        <Field label="Descrição / tipo de culto" htmlFor="desc">
          <input id="desc" className="block h-10 w-full rounded-lg px-3 text-sm ring-1 ring-slate-200 ring-inset focus:ring-2 focus:ring-navy-600 focus:outline-none" value={description} maxLength={120} onChange={(e) => setDescription(e.target.value)} />
        </Field>
        <Field label="Observações" htmlFor="notes" hint={`${notes.length}/500`}>
          <Textarea id="notes" rows={4} maxLength={500} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Ex.: Santa Ceia, culto especial de jovens..." />
        </Field>
      </div>
    </Modal>
  )
}
