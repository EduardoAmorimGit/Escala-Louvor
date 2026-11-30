import { AlertTriangle, ClipboardList, Mic, Plus, Send, Undo2, X } from 'lucide-react'
import { AnimatePresence, motion } from 'motion/react'
import { useEffect, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { api, errorMessage } from '../../api/client'
import type { AvailabilityStatus, Instrument, MonthData, MusicianAvailability, ScaleData, ScaleStatus } from '../../api/types'
import { ServiceList } from '../../components/ServiceList'
import { MonthEmpty, MonthPicker, ScaleBadge } from '../../components/shared'
import { Button, Card, CardHeader, EmptyState, ErrorState, Modal, PageHeader, Spinner, cx } from '../../components/ui'
import { serviceTitle } from '../../lib/format'
import { useApi } from '../../lib/useApi'
import { useMonthParam } from '../../lib/useMonthParam'

interface Slot {
  userId: number
  instrumentId: number | null
}

const STATUS_ORDER: Record<AvailabilityStatus, number> = { AVAILABLE: 0, PENDING: 1, UNAVAILABLE: 2 }
const STATUS_LABEL: Record<AvailabilityStatus, string> = { AVAILABLE: 'disponível', PENDING: 'não respondeu', UNAVAILABLE: 'indisponível' }

export default function ScaleBuilder() {
  const { year, month, setMonth, serviceId, setServiceId } = useMonthParam()
  const monthData = useApi<MonthData>(`/api/admin/months/${year}/${month}?status=active`)
  const selectedId = serviceId ?? monthData.data?.services[0]?.id ?? null

  return (
    <>
      <PageHeader title="Montar escala" description="Escolha o culto e defina quem toca cada instrumento e quem participa do vocal." actions={<MonthPicker year={year} month={month} onChange={setMonth} />} />
      {monthData.loading && !monthData.data ? (
        <Spinner />
      ) : monthData.error ? (
        <ErrorState message={monthData.error} onRetry={monthData.reload} />
      ) : !monthData.data?.generated ? (
        <Card><MonthEmpty year={year} month={month} /></Card>
      ) : (
        <div className="grid gap-6 lg:grid-cols-[280px_1fr]">
          <Card className="self-start overflow-hidden">
            <CardHeader title="Cultos ativos" />
            <ServiceList services={monthData.data.services} selectedId={selectedId} onSelect={setServiceId} extra={(s) => <ScaleBadge status={s.scaleStatus} />} />
          </Card>
          <div className="min-w-0">{selectedId ? <Builder key={selectedId} serviceId={selectedId} onSaved={monthData.reload} /> : <Card><EmptyState title="Nenhum culto ativo neste mês" /></Card>}</div>
        </div>
      )}
    </>
  )
}

function Builder({ serviceId, onSaved }: { serviceId: number; onSaved: () => void }) {
  const { data, setData, error, loading, reload } = useApi<ScaleData>(`/api/admin/services/${serviceId}/scale`)
  const instruments = useApi<Instrument[]>('/api/admin/instruments')
  const [slots, setSlots] = useState<Slot[]>([])
  const [showAll, setShowAll] = useState(false)
  const [saving, setSaving] = useState<ScaleStatus | null>(null)
  const [confirm, setConfirm] = useState<{ status: ScaleStatus; people: MusicianAvailability[] } | null>(null)

  useEffect(() => {
    if (data) setSlots(data.assignments.map((a) => ({ userId: a.userId, instrumentId: a.instrumentId })))
  }, [data])

  const byId = useMemo(() => new Map(data?.candidates.map((c) => [c.id, c]) ?? []), [data])
  const functions = useMemo(() => {
    const used = new Set(slots.map((s) => s.instrumentId))
    return [{ id: null as number | null, name: 'Vocal' }, ...(instruments.data ?? []).filter((i) => i.active || used.has(i.id)).map((i) => ({ id: i.id as number | null, name: i.name }))]
  }, [instruments.data, slots])

  if (loading && !data) return <Spinner />
  if (error) return <ErrorState message={error} onRetry={reload} />
  if (!data) return null

  const original = JSON.stringify(data.assignments.map((a) => ({ userId: a.userId, instrumentId: a.instrumentId })))
  const dirty = JSON.stringify(slots) !== original
  const published = data.service.scaleStatus === 'PUBLISHED'

  const add = (userId: number, instrumentId: number | null) => {
    if (slots.some((s) => s.userId === userId && s.instrumentId === instrumentId)) return toast.error('Este músico já está nesta função.')
    if (instrumentId !== null && slots.some((s) => s.userId === userId && s.instrumentId !== null)) {
      return toast.error(`${byId.get(userId)?.fullName} já está em outro instrumento. Cada músico toca apenas um instrumento por culto (o vocal pode ser acumulado).`)
    }
    setSlots([...slots, { userId, instrumentId }])
  }
  const remove = (slot: Slot) => setSlots(slots.filter((s) => !(s.userId === slot.userId && s.instrumentId === slot.instrumentId)))

  const request = (status: ScaleStatus) => {
    if (status === 'PUBLISHED' && slots.length === 0) return toast.error('Adicione pelo menos um integrante antes de publicar.')
    const risky = [...new Set(slots.map((s) => s.userId))].map((id) => byId.get(id)!).filter((m) => m && m.status !== 'AVAILABLE')
    if (risky.length) setConfirm({ status, people: risky })
    else save(status)
  }

  const save = async (status: ScaleStatus) => {
    setConfirm(null)
    setSaving(status)
    try {
      const saved = await api.put<ScaleData>(`/api/admin/services/${serviceId}/scale`, { assignments: slots, status })
      setData(saved)
      onSaved()
      toast.success(status === 'PUBLISHED' ? 'Escala publicada. Os músicos escalados já podem visualizar.' : 'Escala salva como rascunho.')
    } catch (err) {
      toast.error(errorMessage(err))
    } finally {
      setSaving(null)
    }
  }

  const instrumentOf = (userId: number) => {
    const slot = slots.find((s) => s.userId === userId && s.instrumentId !== null)
    return slot ? functions.find((f) => f.id === slot.instrumentId)?.name ?? 'outro instrumento' : null
  }

  const candidatesFor = (instrumentId: number | null) =>
    data.candidates
      .filter((c) => showAll || (instrumentId === null ? c.singsVocal : c.instruments.some((i) => i.id === instrumentId)))
      .filter((c) => !slots.some((s) => s.userId === c.id && s.instrumentId === instrumentId))
      .sort((a, b) => STATUS_ORDER[a.status] - STATUS_ORDER[b.status] || a.fullName.localeCompare(b.fullName))

  return (
    <Card className="overflow-hidden">
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 px-5 py-4">
        <div>
          <p className="text-xs font-semibold tracking-wider text-gold-600 uppercase">Escala</p>
          <h2 className="text-xl font-extrabold text-navy-900">{serviceTitle(data.service)}</h2>
          <div className="mt-1 flex items-center gap-2"><ScaleBadge status={data.service.scaleStatus} /><AnimatePresence>{dirty && <motion.span initial={{ opacity: 0, x: -4 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0 }} className="text-xs font-semibold text-amber-700">Alterações não salvas</motion.span>}</AnimatePresence></div>
        </div>
        <label className="flex items-center gap-2 text-sm text-slate-600">
          <input type="checkbox" checked={showAll} onChange={(e) => setShowAll(e.target.checked)} className="size-4 rounded border-slate-300 text-navy-900" />
          Mostrar músicos sem a habilidade
        </label>
      </div>

      <div className="flex flex-wrap gap-4 border-b border-slate-100 bg-slate-50/60 px-5 py-2.5 text-xs text-slate-600">
        <span className="flex items-center gap-1.5"><span className="size-2.5 rounded-full bg-emerald-500" /> Disponível</span>
        <span className="flex items-center gap-1.5"><span className="size-2.5 rounded-full bg-slate-400" /> Não respondeu</span>
        <span className="flex items-center gap-1.5"><span className="size-2.5 rounded-full bg-red-500" /> Indisponível</span>
      </div>

      <ul className="stagger divide-y divide-slate-100">
        {functions.map((f) => {
          const assigned = slots.filter((s) => s.instrumentId === f.id)
          const options = candidatesFor(f.id)
          return (
            <li key={f.id ?? 'vocal'} className="grid gap-3 px-5 py-4 sm:grid-cols-[140px_1fr]">
              <div className="flex items-center gap-2 font-medium text-navy-900">
                {f.id === null && <Mic className="size-4 text-gold-500" />}
                {f.name}
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <AnimatePresence initial={false} mode="popLayout">
                {assigned.map((s) => {
                  const m = byId.get(s.userId)
                  const st = m?.status ?? 'PENDING'
                  return (
                    <motion.span
                      layout
                      key={s.userId}
                      initial={{ opacity: 0, scale: 0.85 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0, scale: 0.85 }}
                      transition={{ type: 'spring', stiffness: 520, damping: 32 }}
                      className={cx('inline-flex h-9 items-center gap-2 rounded-lg pr-1 pl-3 text-sm font-medium ring-1 ring-inset', st === 'AVAILABLE' ? 'bg-emerald-50 text-emerald-800 ring-emerald-200' : st === 'UNAVAILABLE' ? 'bg-red-50 text-red-800 ring-red-200' : 'bg-slate-50 text-slate-700 ring-slate-200')}>
                      {st !== 'AVAILABLE' && <AlertTriangle className="size-3.5" aria-label={STATUS_LABEL[st]} />}
                      {m?.fullName ?? 'Músico'}
                      <button onClick={() => remove(s)} className="rounded p-1 hover:bg-black/5" aria-label={`Remover ${m?.fullName} de ${f.name}`}><X className="size-3.5" /></button>
                    </motion.span>
                  )
                })}
                </AnimatePresence>
                <AddSelect options={options} onPick={(id) => add(id, f.id)} label={`Adicionar em ${f.name}`} busyWith={f.id === null ? () => null : instrumentOf} />
              </div>
            </li>
          )
        })}
      </ul>

      {slots.length === 0 && <EmptyState icon={<ClipboardList className="size-5" />} title="Nenhum integrante escalado" description="Use os botões “Adicionar” para montar a equipe." />}

      <div className="sticky bottom-0 flex flex-wrap items-center justify-end gap-2 border-t border-slate-100 bg-white/95 px-5 py-3 backdrop-blur">
        {dirty && <Button variant="ghost" onClick={() => setSlots(JSON.parse(original))}><Undo2 className="size-4" /> Desfazer</Button>}
        <Button variant="secondary" onClick={() => request('DRAFT')} loading={saving === 'DRAFT'}>{published ? 'Voltar para rascunho' : 'Salvar rascunho'}</Button>
        <Button variant="gold" onClick={() => request('PUBLISHED')} loading={saving === 'PUBLISHED'}><Send className="size-4" /> {published ? 'Salvar e manter publicada' : 'Publicar escala'}</Button>
      </div>

      <Modal
        open={!!confirm}
        onClose={() => setConfirm(null)}
        title="Confirmar escala"
        footer={<><Button variant="secondary" onClick={() => setConfirm(null)}>Revisar</Button><Button onClick={() => confirm && save(confirm.status)}>Confirmar mesmo assim</Button></>}
      >
        <div className="flex gap-3">
          <AlertTriangle className="mt-0.5 size-5 shrink-0 text-amber-600" />
          <div className="text-sm text-slate-700">
            <p>Os seguintes integrantes não informaram disponibilidade para este culto:</p>
            <ul className="mt-3 space-y-1">
              {confirm?.people.map((p) => (
                <li key={p.id} className="flex items-center justify-between rounded-md bg-slate-50 px-3 py-1.5">
                  <span className="font-medium">{p.fullName}</span>
                  <span className={p.status === 'UNAVAILABLE' ? 'text-red-700' : 'text-slate-500'}>{STATUS_LABEL[p.status]}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </Modal>
    </Card>
  )
}

function AddSelect({ options, onPick, label, busyWith }: { options: MusicianAvailability[]; onPick: (id: number) => void; label: string; busyWith: (userId: number) => string | null }) {
  const busy = options.filter((o) => busyWith(o.id))
  const free = options.filter((o) => !busyWith(o.id))
  const groups: [AvailabilityStatus, string][] = [['AVAILABLE', 'Disponíveis'], ['PENDING', 'Não responderam'], ['UNAVAILABLE', 'Indisponíveis']]
  return (
    <div className="relative">
      <select
        aria-label={label}
        value=""
        onChange={(e) => e.target.value && onPick(Number(e.target.value))}
        className="h-9 cursor-pointer appearance-none rounded-lg border border-dashed border-slate-300 bg-white pr-3 pl-8 text-sm text-slate-600 hover:border-navy-600 hover:text-navy-900 focus:ring-2 focus:ring-navy-600 focus:outline-none"
      >
        <option value="">Adicionar</option>
        {groups.map(([status, title]) => {
          const list = free.filter((o) => o.status === status)
          return list.length ? (
            <optgroup key={status} label={title}>
              {list.map((o) => <option key={o.id} value={o.id}>{o.fullName}</option>)}
            </optgroup>
          ) : null
        })}
        {busy.length > 0 && (
          <optgroup label="Já escalados em outro instrumento">
            {busy.map((o) => <option key={o.id} value={o.id} disabled>{o.fullName} ({busyWith(o.id)})</option>)}
          </optgroup>
        )}
      </select>
      <Plus className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-slate-400" />
    </div>
  )
}
