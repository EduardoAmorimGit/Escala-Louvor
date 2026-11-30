import { ArrowDown, ArrowUp, ExternalLink, ListMusic, Mic, Plus, Save, Trash2 } from 'lucide-react'
import { AnimatePresence, motion } from 'motion/react'
import { useEffect, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { api, errorMessage } from '../../api/client'
import type { MonthData, Musician, RepertoireItem, ScaleData, Song } from '../../api/types'
import { ServiceList } from '../../components/ServiceList'
import { MonthEmpty, MonthPicker } from '../../components/shared'
import { Badge, Button, Card, CardHeader, Chip, EmptyState, ErrorState, Input, PageHeader, Select, Spinner } from '../../components/ui'
import { isUrl, linkLabel, serviceTitle } from '../../lib/format'
import { useApi } from '../../lib/useApi'
import { useMonthParam } from '../../lib/useMonthParam'
import { SongForm } from './Songs'

interface Row {
  key: string
  songId: number
  songKey: string
  link: string
  notes: string
  vocalistIds: number[]
}

let seq = 0
const rowKey = () => `r${++seq}`

export default function Repertoire() {
  const { year, month, setMonth, serviceId, setServiceId } = useMonthParam()
  const monthData = useApi<MonthData>(`/api/admin/months/${year}/${month}`)
  const selectedId = serviceId ?? monthData.data?.services.find((s) => s.active)?.id ?? null

  return (
    <>
      <PageHeader title="Repertórios" description="Monte a lista de músicas de cada culto com tom, link e vocalistas." actions={<MonthPicker year={year} month={month} onChange={setMonth} />} />
      {monthData.loading && !monthData.data ? (
        <Spinner />
      ) : monthData.error ? (
        <ErrorState message={monthData.error} onRetry={monthData.reload} />
      ) : !monthData.data?.generated ? (
        <Card><MonthEmpty year={year} month={month} /></Card>
      ) : (
        <div className="grid gap-6 lg:grid-cols-[280px_1fr]">
          <Card className="self-start overflow-hidden">
            <CardHeader title="Cultos do mês" />
            <ServiceList services={monthData.data.services} selectedId={selectedId} onSelect={setServiceId} extra={(s) => (s.songCount ? <Badge tone="navy">{s.songCount} músicas</Badge> : <Badge>Sem repertório</Badge>)} />
          </Card>
          <div className="min-w-0">{selectedId ? <Editor key={selectedId} serviceId={selectedId} onSaved={monthData.reload} /> : <Card><EmptyState title="Nenhum culto neste mês" /></Card>}</div>
        </div>
      )}
    </>
  )
}

function Editor({ serviceId, onSaved }: { serviceId: number; onSaved: () => void }) {
  const repertoire = useApi<RepertoireItem[]>(`/api/admin/services/${serviceId}/repertoire`)
  const scale = useApi<ScaleData>(`/api/admin/services/${serviceId}/scale`)
  const songs = useApi<Song[]>('/api/admin/songs')
  const vocalists = useApi<Musician[]>('/api/admin/musicians?vocal=true&active=true')
  const [rows, setRows] = useState<Row[]>([])
  const [toAdd, setToAdd] = useState('')
  const [saving, setSaving] = useState(false)
  const [creating, setCreating] = useState(false)
  const [dirty, setDirty] = useState(false)

  useEffect(() => {
    if (!repertoire.data) return
    setRows(repertoire.data.map((r) => ({ key: rowKey(), songId: r.songId, songKey: r.key ?? '', link: r.link ?? '', notes: r.notes ?? '', vocalistIds: r.vocalists.map((v) => v.id) })))
    setDirty(false)
  }, [repertoire.data])

  const songMap = useMemo(() => new Map(songs.data?.map((s) => [s.id, s]) ?? []), [songs.data])
  const scaledVocal = useMemo(() => new Set(scale.data?.assignments.filter((a) => a.instrumentId === null).map((a) => a.userId) ?? []), [scale.data])
  const vocalOptions = useMemo(() => [...(vocalists.data ?? [])].sort((a, b) => Number(scaledVocal.has(b.id)) - Number(scaledVocal.has(a.id)) || a.fullName.localeCompare(b.fullName)), [vocalists.data, scaledVocal])

  if ((repertoire.loading && !repertoire.data) || (songs.loading && !songs.data)) return <Spinner />
  if (repertoire.error) return <ErrorState message={repertoire.error} onRetry={repertoire.reload} />
  const service = scale.data?.service

  const update = (key: string, patch: Partial<Row>) => {
    setRows(rows.map((r) => (r.key === key ? { ...r, ...patch } : r)))
    setDirty(true)
  }
  const move = (index: number, delta: number) => {
    const next = [...rows]
    const [row] = next.splice(index, 1)
    next.splice(index + delta, 0, row)
    setRows(next)
    setDirty(true)
  }
  const addSong = (song: Song) => {
    setRows([...rows, { key: rowKey(), songId: song.id, songKey: song.originalKey ?? '', link: song.link ?? '', notes: '', vocalistIds: [] }])
    setToAdd('')
    setDirty(true)
  }

  const save = async () => {
    const bad = rows.find((r) => r.link.trim() && !isUrl(r.link))
    if (bad) return toast.error(`Link inválido em “${songMap.get(bad.songId)?.title}”. Use http:// ou https://`)
    setSaving(true)
    try {
      const saved = await api.put<RepertoireItem[]>(`/api/admin/services/${serviceId}/repertoire`, {
        items: rows.map((r) => ({ songId: r.songId, key: r.songKey, link: r.link, notes: r.notes, vocalistIds: r.vocalistIds })),
      })
      repertoire.setData(saved)
      onSaved()
      toast.success('Repertório salvo.')
    } catch (err) {
      toast.error(errorMessage(err))
    } finally {
      setSaving(false)
    }
  }

  return (
    <Card className="overflow-hidden">
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 px-5 py-4">
        <div>
          <p className="text-xs font-semibold tracking-wider text-gold-600 uppercase">Repertório</p>
          <h2 className="text-xl font-extrabold text-navy-900">{service ? serviceTitle(service) : 'Culto'}</h2>
          {service && !service.active && <Badge tone="red">Culto desativado</Badge>}
          {dirty && <p className="mt-1 text-xs font-medium text-amber-700">Alterações não salvas</p>}
        </div>
      </div>

      {rows.length === 0 ? (
        <EmptyState icon={<ListMusic className="size-5" />} title="Nenhuma música no repertório" description="Adicione músicas do banco abaixo." />
      ) : (
        <ol className="divide-y divide-slate-100">
          <AnimatePresence initial={false}>
          {rows.map((r, index) => {
            const song = songMap.get(r.songId)
            return (
              <motion.li
                key={r.key}
                layout
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, x: -16, transition: { duration: 0.18 } }}
                transition={{ type: 'spring', stiffness: 420, damping: 38 }}
                className="bg-white px-5 py-4"
              >
                <div className="flex items-start gap-3">
                  <span className="tabular w-6 pt-1 text-xl font-extrabold text-gold-500">{index + 1}</span>
                  <div className="min-w-0 flex-1 space-y-3">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <p className="font-semibold text-navy-900">{song?.title ?? 'Música removida'}</p>
                        <p className="text-sm text-slate-500">{song?.artist ?? ''}{song?.originalKey ? ` · Tom original ${song.originalKey}` : ''}</p>
                      </div>
                      <div className="flex gap-1">
                        <Button size="sm" variant="ghost" disabled={index === 0} onClick={() => move(index, -1)} aria-label="Subir"><ArrowUp className="size-4" /></Button>
                        <Button size="sm" variant="ghost" disabled={index === rows.length - 1} onClick={() => move(index, 1)} aria-label="Descer"><ArrowDown className="size-4" /></Button>
                        <Button size="sm" variant="ghost" onClick={() => { setRows(rows.filter((x) => x.key !== r.key)); setDirty(true) }} aria-label="Remover"><Trash2 className="size-4 text-red-600" /></Button>
                      </div>
                    </div>
                    <div className="grid gap-2 sm:grid-cols-[100px_1fr_1fr]">
                      <Input value={r.songKey} onChange={(e) => update(r.key, { songKey: e.target.value })} placeholder="Tom" maxLength={10} aria-label="Tom" />
                      <div className="relative">
                        <Input value={r.link} onChange={(e) => update(r.key, { link: e.target.value })} placeholder="Link de referência" aria-label="Link" className={r.link ? 'pr-9' : ''} />
                        {r.link && isUrl(r.link) && (
                          <a href={r.link} target="_blank" rel="noreferrer" className="absolute top-1/2 right-2.5 -translate-y-1/2 text-navy-600" title={linkLabel(r.link)}><ExternalLink className="size-4" /></a>
                        )}
                      </div>
                      <Input value={r.notes} onChange={(e) => update(r.key, { notes: e.target.value })} placeholder="Observações" maxLength={500} aria-label="Observações" />
                    </div>
                    <div>
                      <p className="mb-1.5 flex items-center gap-1.5 text-xs font-medium text-slate-500"><Mic className="size-3.5" /> Vocalistas responsáveis</p>
                      <div className="flex flex-wrap gap-1.5">
                        {vocalOptions.length === 0 && <span className="text-sm text-slate-400">Nenhum músico ativo participa do vocal.</span>}
                        {vocalOptions.map((v) => {
                          const on = r.vocalistIds.includes(v.id)
                          return (
                            <Chip key={v.id} selected={on} onClick={() => update(r.key, { vocalistIds: on ? r.vocalistIds.filter((x) => x !== v.id) : [...r.vocalistIds, v.id] })}>
                              {v.fullName.split(' ')[0]} {v.fullName.split(' ').slice(-1)[0] !== v.fullName.split(' ')[0] && v.fullName.split(' ').slice(-1)[0].slice(0, 1) + '.'}
                              {scaledVocal.has(v.id) && <span className={on ? 'text-gold-400' : 'text-gold-600'} title="Escalado no vocal deste culto">•</span>}
                            </Chip>
                          )
                        })}
                      </div>
                    </div>
                  </div>
                </div>
              </motion.li>
            )
          })}
          </AnimatePresence>
        </ol>
      )}

      <div className="flex flex-wrap items-center gap-2 border-t border-slate-100 bg-slate-50/60 px-5 py-3">
        <Select value={toAdd} onChange={(e) => setToAdd(e.target.value)} className="max-w-xs" aria-label="Música para adicionar">
          <option value="">Selecione uma música do banco</option>
          {songs.data?.map((s) => <option key={s.id} value={s.id}>{s.title}{s.artist ? ` — ${s.artist}` : ''}</option>)}
        </Select>
        <Button variant="secondary" disabled={!toAdd} onClick={() => { const s = songMap.get(Number(toAdd)); if (s) addSong(s) }}><Plus className="size-4" /> Adicionar</Button>
        <Button variant="ghost" onClick={() => setCreating(true)}>Cadastrar nova música</Button>
        <div className="ml-auto">
          <Button onClick={save} loading={saving} disabled={!dirty}><Save className="size-4" /> Salvar repertório</Button>
        </div>
      </div>
      {scaledVocal.size > 0 && <p className="px-5 pb-3 text-xs text-slate-500"><span className="text-gold-600">•</span> indica quem está escalado no vocal deste culto.</p>}

      {creating && (
        <SongForm
          song={null}
          onClose={() => setCreating(false)}
          onSaved={async (s) => {
            setCreating(false)
            await songs.reload()
            addSong(s)
          }}
        />
      )}
    </Card>
  )
}
