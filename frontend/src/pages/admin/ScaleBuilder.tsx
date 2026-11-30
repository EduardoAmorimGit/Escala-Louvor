import { AlertTriangle, ClipboardList, ListMusic, Mic, Plus, Send, Undo2, Users, X } from 'lucide-react'
import { AnimatePresence, motion } from 'motion/react'
import { useEffect, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { api, errorMessage } from '../../api/client'
import type { AvailabilityStatus, Instrument, MonthData, MusicianAvailability, ScaleData, ScaleStatus } from '../../api/types'
import { ServiceList } from '../../components/ServiceList'
import { MonthEmpty, MonthPicker, ScaleBadge } from '../../components/shared'
import { Badge, Button, Card, CardHeader, EmptyState, ErrorState, Modal, PageHeader, Spinner, Tabs, cx } from '../../components/ui'
import { serviceTitle, plural } from '../../lib/format'
import { useApi } from '../../lib/useApi'
import { useMonthParam } from '../../lib/useMonthParam'
import { RepertoireEditor } from './Repertoire'

interface Slot {
  userId: number
  instrumentId: number
}

const STATUS_ORDER: Record<AvailabilityStatus, number> = { AVAILABLE: 0, PENDING: 1, UNAVAILABLE: 2 }
const STATUS_LABEL: Record<AvailabilityStatus, string> = { AVAILABLE: 'disponível', PENDING: 'não respondeu', UNAVAILABLE: 'indisponível' }

type Section = 'team' | 'songs'

/** Escala e repertório do culto na mesma tela. */
export default function ScaleBuilder() {
  const { year, month, setMonth, serviceId, setServiceId } = useMonthParam()
  const monthData = useApi<MonthData>(`/api/admin/months/${year}/${month}?status=active`)
  const selectedId = serviceId ?? monthData.data?.services[0]?.id ?? null
  const [section, setSection] = useState<Section>('team')
  // Incrementado ao salvar a escala, para o repertório recarregar quem está no vocal.
  const [scaleVersion, setScaleVersion] = useState(0)

  const selected = monthData.data?.services.find((s) => s.id === selectedId)

  return (
    <>
      <PageHeader
        title="Escala e repertório"
        description="Escolha o culto, defina quem vai servir e monte a lista de músicas."
        actions={<MonthPicker year={year} month={month} onChange={setMonth} />}
      />
      {monthData.loading && !monthData.data ? (
        <Spinner />
      ) : monthData.error ? (
        <ErrorState message={monthData.error} onRetry={monthData.reload} />
      ) : !monthData.data?.generated ? (
        <Card><MonthEmpty year={year} month={month} /></Card>
      ) : (
        <div className="grid gap-6 lg:grid-cols-[280px_1fr]">
          <Card className="self-start overflow-hidden lg:sticky lg:top-6">
            <CardHeader title="Cultos do mês" />
            <ServiceList
              services={monthData.data.services}
              selectedId={selectedId}
              onSelect={setServiceId}
              extra={(s) => (
                <>
                  <ScaleBadge status={s.scaleStatus} />
                  {s.songCount > 0 && <Badge tone="navy">{plural(s.songCount, 'música', 'músicas')}</Badge>}
                </>
              )}
            />
          </Card>
          <div className="min-w-0">
            {selectedId && selected ? (
              <Card className="overflow-hidden">
                <div className="border-b border-slate-100 px-5 pt-4">
                  <p className="text-xs font-bold tracking-wider text-gold-600 uppercase">Culto</p>
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="text-xl font-extrabold text-navy-900">{serviceTitle(selected)}</h2>
                    <ScaleBadge status={selected.scaleStatus} />
                  </div>
                  <div className="mt-3 -mb-px">
                    <Tabs
                      value={section}
                      onChange={setSection}
                      items={[
                        { value: 'team', label: <span className="flex items-center gap-1.5"><Users className="size-4" /> Equipe ({selected.assignmentCount})</span> },
                        { value: 'songs', label: <span className="flex items-center gap-1.5"><ListMusic className="size-4" /> Repertório ({selected.songCount})</span> },
                      ]}
                    />
                  </div>
                  <div className="h-3" />
                </div>
                <AnimatePresence mode="wait" initial={false}>
                  <motion.div key={`${selectedId}-${section}`} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -4 }} transition={{ duration: 0.18 }}>
                    {section === 'team' ? (
                      <TeamEditor
                        serviceId={selectedId}
                        onSaved={() => {
                          monthData.reload()
                          setScaleVersion((v) => v + 1)
                        }}
                        onGoToSongs={() => setSection('songs')}
                      />
                    ) : (
                      <RepertoireEditor serviceId={selectedId} scaleVersion={scaleVersion} onSaved={monthData.reload} />
                    )}
                  </motion.div>
                </AnimatePresence>
              </Card>
            ) : (
              <Card><EmptyState icon={<ClipboardList className="size-5" />} title="Nenhum culto ativo neste mês" /></Card>
            )}
          </div>
        </div>
      )}
    </>
  )
}

function TeamEditor({ serviceId, onSaved, onGoToSongs }: { serviceId: number; onSaved: () => void; onGoToSongs: () => void }) {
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
    return (instruments.data ?? []).filter((i) => i.active || used.has(i.id))
  }, [instruments.data, slots])
  const vocalIds = useMemo(() => new Set(functions.filter((f) => f.vocal).map((f) => f.id)), [functions])

  if ((loading && !data) || (instruments.loading && !instruments.data)) return <div className="p-5"><Spinner rows={3} /></div>
  if (error) return <div className="p-5"><ErrorState message={error} onRetry={reload} /></div>
  if (!data) return null

  const original = JSON.stringify(data.assignments.map((a) => ({ userId: a.userId, instrumentId: a.instrumentId })))
  const dirty = JSON.stringify(slots) !== original
  const published = data.service.scaleStatus === 'PUBLISHED'

  /** Instrumento (exceto vocal) em que o músico já está neste culto. */
  const instrumentOf = (userId: number) => {
    const slot = slots.find((s) => s.userId === userId && !vocalIds.has(s.instrumentId))
    return slot ? functions.find((f) => f.id === slot.instrumentId)?.name ?? 'outro instrumento' : null
  }

  const add = (userId: number, instrumentId: number) => {
    if (slots.some((s) => s.userId === userId && s.instrumentId === instrumentId)) return toast.error('Este músico já está nesta função.')
    if (!vocalIds.has(instrumentId) && instrumentOf(userId)) {
      return toast.error(`${byId.get(userId)?.fullName} já está no ${instrumentOf(userId)}. Cada músico toca um instrumento por culto (o vocal pode ser acumulado).`)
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
      toast.success(status === 'PUBLISHED' ? 'Escala publicada. Os músicos escalados já podem ver.' : 'Escala salva como rascunho.', {
        action: { label: 'Montar repertório', onClick: onGoToSongs },
      })
    } catch (err) {
      toast.error(errorMessage(err))
    } finally {
      setSaving(null)
    }
  }

  const candidatesFor = (instrumentId: number) =>
    data.candidates
      .filter((c) => showAll || c.instruments.some((i) => i.id === instrumentId))
      .filter((c) => !slots.some((s) => s.userId === c.id && s.instrumentId === instrumentId))
      .sort((a, b) => STATUS_ORDER[a.status] - STATUS_ORDER[b.status] || a.fullName.localeCompare(b.fullName))

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 bg-slate-50/60 px-5 py-2.5">
        <div className="flex flex-wrap gap-4 text-xs text-slate-600">
          <span className="flex items-center gap-1.5"><span className="size-2.5 rounded-full bg-emerald-500" /> Disponível</span>
          <span className="flex items-center gap-1.5"><span className="size-2.5 rounded-full bg-slate-400" /> Não respondeu</span>
          <span className="flex items-center gap-1.5"><span className="size-2.5 rounded-full bg-red-500" /> Indisponível</span>
        </div>
        <label className="flex items-center gap-2 text-xs text-slate-600">
          <input type="checkbox" checked={showAll} onChange={(e) => setShowAll(e.target.checked)} className="size-4 rounded border-slate-300" />
          Mostrar quem não tem a habilidade
        </label>
      </div>

      <ul className="divide-y divide-slate-100">
        {functions.map((f) => {
          const assigned = slots.filter((s) => s.instrumentId === f.id)
          return (
            <li key={f.id} className="grid gap-3 px-5 py-4 sm:grid-cols-[140px_1fr]">
              <div className="flex items-center gap-2 font-bold text-navy-900">
                {f.vocal && <Mic className="size-4 text-gold-500" />}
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
                        className={cx('inline-flex h-9 items-center gap-2 rounded-lg pr-1 pl-3 text-sm font-semibold ring-1 ring-inset', st === 'AVAILABLE' ? 'bg-emerald-50 text-emerald-800 ring-emerald-200' : st === 'UNAVAILABLE' ? 'bg-red-50 text-red-800 ring-red-200' : 'bg-slate-50 text-slate-700 ring-slate-200')}
                      >
                        {st !== 'AVAILABLE' && <AlertTriangle className="size-3.5" aria-label={STATUS_LABEL[st]} />}
                        {m?.fullName ?? 'Músico'}
                        <button onClick={() => remove(s)} className="rounded p-1 hover:bg-black/5" aria-label={`Remover ${m?.fullName} de ${f.name}`}><X className="size-3.5" /></button>
                      </motion.span>
                    )
                  })}
                </AnimatePresence>
                <AddSelect options={candidatesFor(f.id)} onPick={(id) => add(id, f.id)} label={`Adicionar em ${f.name}`} busyWith={f.vocal ? () => null : instrumentOf} />
              </div>
            </li>
          )
        })}
      </ul>

      {slots.length === 0 && <p className="px-5 pb-2 text-sm text-slate-500">Use “Adicionar” em cada função para montar a equipe.</p>}

      <div className="sticky bottom-0 flex flex-wrap items-center justify-end gap-2 border-t border-slate-100 bg-white/95 px-5 py-3 backdrop-blur">
        <AnimatePresence>{dirty && <motion.span initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="mr-auto text-xs font-semibold text-amber-700">Alterações não salvas</motion.span>}</AnimatePresence>
        {dirty && <Button variant="ghost" onClick={() => setSlots(JSON.parse(original))}><Undo2 className="size-4" /> Desfazer</Button>}
        <Button variant="secondary" onClick={() => request('DRAFT')} loading={saving === 'DRAFT'}>{published ? 'Voltar para rascunho' : 'Salvar rascunho'}</Button>
        <Button variant="gold" onClick={() => request('PUBLISHED')} loading={saving === 'PUBLISHED'}><Send className="size-4" /> {published ? 'Salvar publicada' : 'Publicar escala'}</Button>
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
            <p>Estes integrantes não marcaram disponibilidade para este culto:</p>
            <ul className="mt-3 space-y-1">
              {confirm?.people.map((p) => (
                <li key={p.id} className="flex items-center justify-between rounded-lg bg-slate-50 px-3 py-1.5">
                  <span className="font-semibold">{p.fullName}</span>
                  <span className={p.status === 'UNAVAILABLE' ? 'text-red-700' : 'text-slate-500'}>{STATUS_LABEL[p.status]}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </Modal>
    </>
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
        className="h-9 cursor-pointer appearance-none rounded-lg border border-dashed border-slate-300 bg-white pr-3 pl-8 text-sm font-medium text-slate-600 transition-colors hover:border-navy-500 hover:text-navy-900 focus:ring-2 focus:ring-navy-500 focus:outline-none"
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
          <optgroup label="Já em outro instrumento">
            {busy.map((o) => <option key={o.id} value={o.id} disabled>{o.fullName} ({busyWith(o.id)})</option>)}
          </optgroup>
        )}
      </select>
      <Plus className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-slate-400" />
    </div>
  )
}
