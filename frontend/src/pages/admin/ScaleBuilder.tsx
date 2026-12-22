import { AlertTriangle, ClipboardList, ListMusic, Mic, Plus, Send, Undo2, Users, X } from 'lucide-react'
import { AnimatePresence, motion } from 'motion/react'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { toast } from 'sonner'
import { api, errorMessage } from '../../api/client'
import type { AvailabilityStatus, Instrument, MonthData, MusicianAvailability, ScaleData, ScaleStatus } from '../../api/types'
import { ServiceList } from '../../components/ServiceList'
import { Popover } from '../../components/Popover'
import { MonthEmpty, MonthPicker, ScaleBadge } from '../../components/shared'
import { Badge, Button, Card, CardHeader, EmptyState, ErrorState, Modal, PageHeader, Spinner, Tabs, cx } from '../../components/ui'
import { serviceTitle, plural } from '../../lib/format'
import { useApi } from '../../lib/useApi'
import { scalePending, type RepertoireSummary, type ScalePending } from '../../lib/scalePending'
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
  const services = monthData.data?.services ?? []
  // Culto da URL que não está na lista (ex.: desativado) cai para o primeiro do mês.
  const selectedId = services.some((s) => s.id === serviceId) ? serviceId : services[0]?.id ?? null
  const [section, setSection] = useState<Section>('team')
  // Incrementado ao salvar a escala, para o repertório recarregar quem está no vocal.
  const [scaleVersion, setScaleVersion] = useState(0)
  const [teamDirty, setTeamDirty] = useState(false)
  const [songsDirty, setSongsDirty] = useState(false)
  const [songsSummary, setSongsSummary] = useState<RepertoireSummary | null>(null)
  // Integrantes na tela (salvos ou não); null enquanto a escala carrega.
  const [teamCount, setTeamCount] = useState<number | null>(null)
  const dirty = teamDirty || songsDirty

  const selected = services.find((s) => s.id === selectedId)

  // Avisa antes de fechar ou recarregar a aba com alterações não salvas.
  useEffect(() => {
    if (!dirty) return
    const warn = (e: BeforeUnloadEvent) => e.preventDefault()
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [dirty])

  const confirmDiscard = () => !dirty || window.confirm('Há alterações não salvas na escala ou no repertório. Deseja descartá-las?')
  const changeService = (id: number) => {
    if (id === selectedId || !confirmDiscard()) return
    setTeamDirty(false)
    setSongsDirty(false)
    setServiceId(id)
  }
  const changeMonth = (v: { year: number; month: number }) => {
    if (!confirmDiscard()) return
    setTeamDirty(false)
    setSongsDirty(false)
    setMonth(v)
  }

  return (
    <>
      <PageHeader
        title="Escala e repertório"
        description="Escolha o culto, defina quem vai servir e monte a lista de músicas."
        actions={<MonthPicker year={year} month={month} onChange={changeMonth} />}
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
              onSelect={changeService}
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
                        { value: 'team', label: <span className="flex items-center gap-1.5"><Users className="size-4" /> Equipe ({teamCount ?? selected.assignmentCount}){teamDirty && <span className="size-1.5 rounded-full bg-amber-500" title="Não salvo" />}</span> },
                        { value: 'songs', label: <span className="flex items-center gap-1.5"><ListMusic className="size-4" /> Repertório ({songsSummary?.count ?? selected.songCount}){songsDirty && <span className="size-1.5 rounded-full bg-amber-500" title="Não salvo" />}</span> },
                      ]}
                    />
                  </div>
                  <div className="h-3" />
                </div>
                {/* As duas abas ficam montadas: trocar de aba não perde o que ainda não foi salvo. */}
                <motion.div key={`team-${selectedId}`} hidden={section !== 'team'} initial={false} animate={section === 'team' ? { opacity: 1, y: 0 } : { opacity: 0, y: 6 }} transition={{ duration: 0.2 }}>
                  <TeamEditor
                    serviceId={selectedId}
                    repertoire={songsSummary}
                    onDirtyChange={setTeamDirty}
                    onCountChange={setTeamCount}
                    onSaved={() => {
                      monthData.reload()
                      setScaleVersion((v) => v + 1)
                    }}
                    onGoToSongs={() => setSection('songs')}
                  />
                </motion.div>
                <motion.div key={`songs-${selectedId}`} hidden={section !== 'songs'} initial={false} animate={section === 'songs' ? { opacity: 1, y: 0 } : { opacity: 0, y: 6 }} transition={{ duration: 0.2 }}>
                  <RepertoireEditor serviceId={selectedId} scaleVersion={scaleVersion} onSaved={monthData.reload} onDirtyChange={setSongsDirty} onSummaryChange={setSongsSummary} />
                </motion.div>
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

function TeamEditor({ serviceId, repertoire, onSaved, onGoToSongs, onDirtyChange, onCountChange }: { serviceId: number; repertoire: RepertoireSummary | null; onSaved: () => void; onGoToSongs: () => void; onDirtyChange: (dirty: boolean) => void; onCountChange: (count: number | null) => void }) {
  const { data, setData, error, loading, reload } = useApi<ScaleData>(`/api/admin/services/${serviceId}/scale`)
  const instruments = useApi<Instrument[]>('/api/admin/instruments')
  const [slots, setSlots] = useState<Slot[]>([])
  // A lista já reflete a escala carregada (evita mostrar 0 antes de preencher).
  const [ready, setReady] = useState(false)
  const [saving, setSaving] = useState<ScaleStatus | null>(null)
  const [confirm, setConfirm] = useState<{ status: ScaleStatus; people: MusicianAvailability[] } | null>(null)
  const [pending, setPending] = useState<ScalePending | null>(null)

  useEffect(() => {
    if (!data) return
    setSlots(data.assignments.map((a) => ({ userId: a.userId, instrumentId: a.instrumentId })))
    setReady(true)
  }, [data])

  // Contador da aba "Equipe": muda na hora ao adicionar ou remover.
  useEffect(() => onCountChange(ready ? slots.length : null), [ready, slots.length, onCountChange])

  const byId = useMemo(() => new Map(data?.candidates.map((c) => [c.id, c]) ?? []), [data])
  // Nomes também de quem já está na escala mas foi desativado (não aparece entre os candidatos).
  const names = useMemo(() => new Map(data?.assignments.map((a) => [a.userId, a.fullName]) ?? []), [data])
  const participation = useMemo(() => new Map(data?.assignments.map((a) => [a.userId, a.participation]) ?? []), [data])
  const original = useMemo(() => JSON.stringify(data?.assignments.map((a) => ({ userId: a.userId, instrumentId: a.instrumentId })) ?? []), [data])
  const dirty = !!data && JSON.stringify(slots) !== original
  useEffect(() => onDirtyChange(dirty), [dirty, onDirtyChange])
  const functions = useMemo(() => {
    const used = new Set(slots.map((s) => s.instrumentId))
    return (instruments.data ?? []).filter((i) => i.active || used.has(i.id))
  }, [instruments.data, slots])
  const vocalIds = useMemo(() => new Set(functions.filter((f) => f.vocal).map((f) => f.id)), [functions])

  if ((loading && !data) || (instruments.loading && !instruments.data)) return <div className="p-5"><Spinner rows={3} /></div>
  if (error) return <div className="p-5"><ErrorState message={error} onRetry={reload} /></div>
  if (!data) return null

  const published = data.service.scaleStatus === 'PUBLISHED'

  /** Instrumento (exceto vocal) em que o músico já está neste culto. */
  const instrumentOf = (userId: number) => {
    const slot = slots.find((s) => s.userId === userId && !vocalIds.has(s.instrumentId))
    return slot ? functions.find((f) => f.id === slot.instrumentId)?.name ?? 'outro instrumento' : null
  }

  const add = (userId: number, instrumentId: number) => {
    if (slots.some((s) => s.userId === userId && s.instrumentId === instrumentId)) return toast.error('Este músico já está nesta função.')
    if (!vocalIds.has(instrumentId) && instrumentOf(userId)) {
      return toast.error(`${byId.get(userId)?.fullName ?? names.get(userId)} já está no ${instrumentOf(userId)}. Cada músico toca um instrumento por culto (o vocal pode ser acumulado).`)
    }
    setSlots([...slots, { userId, instrumentId }])
  }
  const remove = (slot: Slot) => setSlots(slots.filter((s) => !(s.userId === slot.userId && s.instrumentId === slot.instrumentId)))

  const request = (status: ScaleStatus) => {
    if (status === 'PUBLISHED' && slots.length === 0) return toast.error('Adicione pelo menos um integrante antes de publicar.')
    // Pendências só avisam: o líder pode publicar mesmo assim.
    const found = status === 'PUBLISHED' ? scalePending(functions, slots, repertoire) : null
    if (found) setPending(found)
    else proceed(status)
  }

  const proceed = (status: ScaleStatus) => {
    setPending(null)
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
      // Só quem tem a habilidade (instrumento ou Vocal) no cadastro.
      .filter((c) => c.instruments.some((i) => i.id === instrumentId))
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
                    // Situação salva (escala publicada): aguardando confirmação ou recusou.
                    const part = participation.get(s.userId)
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
                        <span className={part === 'DECLINED' ? 'line-through opacity-70' : ''}>{m?.fullName ?? names.get(s.userId) ?? 'Músico'}</span>
                        {!m && <span className="text-xs font-normal">(desativado)</span>}
                        {published && part === 'PENDING' && <span className="rounded bg-amber-100 px-1.5 py-0.5 text-[11px] font-bold text-amber-800">aguardando confirmação</span>}
                        {part === 'DECLINED' && <span className="rounded bg-red-100 px-1.5 py-0.5 text-[11px] font-bold text-red-700">recusou</span>}
                        <button onClick={() => remove(s)} className="rounded p-1 hover:bg-black/5" aria-label={`Remover ${m?.fullName ?? names.get(s.userId)} de ${f.name}`}><X className="size-3.5" /></button>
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
        open={!!pending}
        onClose={() => setPending(null)}
        title="Escala incompleta"
        footer={<><Button variant="secondary" onClick={() => setPending(null)}>Voltar e corrigir</Button><Button onClick={() => proceed('PUBLISHED')}>Publicar mesmo assim</Button></>}
      >
        <div className="flex gap-3">
          <AlertTriangle className="mt-0.5 size-5 shrink-0 text-amber-600" />
          <div className="min-w-0 space-y-3 text-sm text-slate-700">
            <p>Esta escala tem pendências. Você pode corrigir agora ou publicar assim mesmo.</p>
            {!!pending?.emptyFunctions.length && (
              <div>
                <p className="font-semibold text-navy-900">Funções sem ninguém</p>
                <p>{pending.emptyFunctions.join(', ')}</p>
              </div>
            )}
            {pending?.emptyRepertoire && (
              <div>
                <p className="font-semibold text-navy-900">Repertório vazio</p>
                <p>Nenhuma música escolhida para este culto.</p>
              </div>
            )}
            {!!pending?.withoutVocal.length && (
              <div>
                <p className="font-semibold text-navy-900">Músicas sem vocal</p>
                <ul className="mt-1 space-y-1">
                  {pending.withoutVocal.map((title, i) => <li key={i} className="rounded-lg bg-slate-50 px-3 py-1.5 break-words">{title}</li>)}
                </ul>
              </div>
            )}
          </div>
        </div>
      </Modal>

      <Modal
        open={!!confirm}
        onClose={() => setConfirm(null)}
        title="Confirmar escala"
        footer={<><Button variant="secondary" onClick={() => setConfirm(null)}>Revisar</Button><Button onClick={() => confirm && save(confirm.status)}>Confirmar mesmo assim</Button></>}
      >
        <div className="flex gap-3">
          <AlertTriangle className="mt-0.5 size-5 shrink-0 text-amber-600" />
          <div className="text-sm text-slate-700">
            <p>Estes integrantes não marcaram disponibilidade para este culto. Ao publicar, cada um recebe um aviso para confirmar se vai participar; só entra na escala quem confirmar.</p>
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
  const [open, setOpen] = useState(false)
  const button = useRef<HTMLButtonElement>(null)
  const busy = options.filter((o) => busyWith(o.id))
  const free = options.filter((o) => !busyWith(o.id))
  const groups: [AvailabilityStatus, string, string][] = [
    ['AVAILABLE', 'Disponíveis', 'bg-emerald-500'],
    ['PENDING', 'Não responderam', 'bg-slate-400'],
    ['UNAVAILABLE', 'Indisponíveis', 'bg-red-500'],
  ]
  const close = useCallback(() => setOpen(false), [])

  return (
    <>
      <button
        ref={button}
        type="button"
        aria-label={label}
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
        className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-dashed border-slate-300 bg-white px-3 text-sm font-medium text-slate-600 transition-colors hover:border-navy-500 hover:text-navy-900"
      >
        <Plus className="size-4" /> Adicionar
      </button>
      <Popover anchor={button} open={open} onClose={close} width={256}>
        {free.length === 0 && busy.length === 0 && <p className="px-3 py-2 text-sm text-slate-500">Ninguém com essa habilidade.</p>}
        {groups.map(([status, title, dot]) => {
          const list = free.filter((o) => o.status === status)
          return list.length ? (
            <div key={status} className="py-1">
              <p className="px-2.5 pb-1 text-[11px] font-bold tracking-wider text-slate-400 uppercase">{title}</p>
              {list.map((o) => (
                <button
                  key={o.id}
                  role="menuitem"
                  type="button"
                  onClick={() => {
                    onPick(o.id)
                    close()
                  }}
                  className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-left text-sm text-slate-700 hover:bg-navy-50 hover:text-navy-900 focus:bg-navy-50 focus:outline-none"
                >
                  <span className={cx('size-2 shrink-0 rounded-full', dot)} />
                  {o.fullName}
                </button>
              ))}
            </div>
          ) : null
        })}
        {busy.length > 0 && (
          <div className="border-t border-slate-100 py-1">
            <p className="px-2.5 pt-1 pb-1 text-[11px] font-bold tracking-wider text-slate-400 uppercase">Já em outro instrumento</p>
            {busy.map((o) => (
              <p key={o.id} className="px-2.5 py-1.5 text-sm text-slate-400">{o.fullName} ({busyWith(o.id)})</p>
            ))}
          </div>
        )}
      </Popover>
    </>
  )
}
