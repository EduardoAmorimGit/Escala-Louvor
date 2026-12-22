import { ArrowDown, ArrowUp, ExternalLink, ListMusic, Mic, Plus, Repeat, Save, Trash2, X } from 'lucide-react'
import { AnimatePresence, motion } from 'motion/react'
import { useEffect, useMemo, useRef, useState } from 'react'
import { toast } from 'sonner'
import { api, errorMessage } from '../../api/client'
import type { Musician, RepertoireItem, ScaleData, SingerKey, Song } from '../../api/types'
import { KeyPicker } from '../../components/KeyPicker'
import { Popover } from '../../components/Popover'
import { Button, EmptyState, ErrorState, Input, Select, Spinner } from '../../components/ui'
import { isUrl, linkLabel } from '../../lib/format'
import type { RepertoireSummary } from '../../lib/scalePending'
import { useApi } from '../../lib/useApi'
import { SongForm } from './Songs'

interface Row {
  key: string
  songId: number
  /** Tom geral: usado só quando ninguém canta (música instrumental). */
  songKey: string
  link: string
  notes: string
  singers: { userId: number; key: string }[]
}

let seq = 0
const rowKey = () => `r${++seq}`

/** Repertório de um culto (usado na tela Escala e repertório). */
export function RepertoireEditor({ serviceId, scaleVersion, onSaved, onDirtyChange, onSummaryChange }: { serviceId: number; scaleVersion: number; onSaved: () => void; onDirtyChange?: (dirty: boolean) => void; onSummaryChange?: (summary: RepertoireSummary | null) => void }) {
  const repertoire = useApi<RepertoireItem[]>(`/api/admin/services/${serviceId}/repertoire`)
  const scale = useApi<ScaleData>(`/api/admin/services/${serviceId}/scale?v=${scaleVersion}`)
  const songs = useApi<Song[]>('/api/admin/songs')
  const vocalists = useApi<Musician[]>('/api/admin/musicians?vocal=true&active=true')
  const singerKeys = useApi<SingerKey[]>('/api/admin/singer-keys')
  const [rows, setRows] = useState<Row[]>([])
  const [toAdd, setToAdd] = useState('')
  const [saving, setSaving] = useState(false)
  const [creating, setCreating] = useState(false)
  const [dirty, setDirty] = useState(false)
  const [openPicker, setOpenPicker] = useState<string | null>(null)
  // A lista já foi preenchida com o repertório salvo (evita contar 0 antes disso).
  const [ready, setReady] = useState(false)

  // Repertório salvo que já foi carregado na lista. A lista só é refeita quando o repertório salvo
  // muda (abrir o culto, salvar); recarregar o banco de músicas não apaga o que ainda não foi salvo.
  const synced = useRef<RepertoireItem[] | null>(null)
  useEffect(() => {
    if (!repertoire.data || !songs.data || synced.current === repertoire.data) return
    synced.current = repertoire.data
    // Reaproveita as chaves das linhas que continuam iguais: após salvar, nada "sai e entra" de novo.
    setRows((prev) =>
      repertoire.data!.map((r, i) => {
        const song = songs.data?.find((x) => x.id === r.songId)
        return {
          key: prev[i]?.songId === r.songId ? prev[i].key : rowKey(),
          songId: r.songId,
          // Campos vazios = usa o tom e o link cadastrados na música.
          // Tom da música no culto = tom do cantor escolhido.
          songKey: r.key ?? '',
          link: r.link && r.link !== song?.link ? r.link : '',
          notes: r.notes ?? '',
          singers: r.vocalists.map((v) => ({ userId: v.id, key: v.key ?? '' })),
        }
      }),
    )
    setDirty(false)
    setReady(true)
  }, [repertoire.data, songs.data])

  useEffect(() => onDirtyChange?.(dirty), [dirty, onDirtyChange])

  const songMap = useMemo(() => new Map(songs.data?.map((s) => [s.id, s]) ?? []), [songs.data])

  // Resumo da lista em edição: contador da aba e pendências ao publicar a escala.
  const summaryKey = ready ? JSON.stringify([rows.length, rows.filter((r) => r.singers.length === 0).map((r) => songMap.get(r.songId)?.title ?? 'Música')]) : null
  useEffect(() => {
    if (!summaryKey) return onSummaryChange?.(null)
    const [count, withoutVocal] = JSON.parse(summaryKey) as [number, string[]]
    onSummaryChange?.({ count, withoutVocal })
  }, [summaryKey, onSummaryChange])
  // Quem está escalado no vocal deste culto aparece primeiro.
  const scaledVocal = useMemo(() => new Set(scale.data?.assignments.filter((a) => a.vocal).map((a) => a.userId) ?? []), [scale.data])
  // Último tom de cada cantor em cada música ("songId:userId" -> tom).
  const rememberedKeys = useMemo(() => new Map(singerKeys.data?.map((k) => [`${k.songId}:${k.userId}`, k.key]) ?? []), [singerKeys.data])
  // Nomes dos cantores (inclui quem já estava no repertório e foi desativado depois).
  const singerNames = useMemo(() => {
    const names = new Map<number, string>()
    repertoire.data?.forEach((r) => r.vocalists.forEach((v) => names.set(v.id, v.fullName)))
    vocalists.data?.forEach((v) => names.set(v.id, v.fullName))
    return names
  }, [repertoire.data, vocalists.data])
  // Só pode cantar quem tem Vocal e marcou disponibilidade para este culto (escalados no vocal primeiro).
  const availableIds = useMemo(() => new Set(scale.data?.candidates.filter((c) => c.status === 'AVAILABLE').map((c) => c.id) ?? []), [scale.data])
  const vocalOptions = useMemo(
    () =>
      (vocalists.data ?? [])
        .filter((v) => availableIds.has(v.id))
        .sort((a, b) => Number(scaledVocal.has(b.id)) - Number(scaledVocal.has(a.id)) || a.fullName.localeCompare(b.fullName)),
    [vocalists.data, scaledVocal, availableIds],
  )

  if ((repertoire.loading && !repertoire.data) || (songs.loading && !songs.data)) return <div className="p-5"><Spinner rows={3} /></div>
  if (repertoire.error) return <div className="p-5"><ErrorState message={repertoire.error} onRetry={repertoire.reload} /></div>

  const update = (key: string, patch: Partial<Row>) => {
    setRows((prev) => prev.map((r) => (r.key === key ? { ...r, ...patch } : r)))
    setDirty(true)
  }
  const move = (index: number, delta: number) => {
    setRows((prev) => {
      const next = [...prev]
      const [row] = next.splice(index, 1)
      next.splice(index + delta, 0, row)
      return next
    })
    setDirty(true)
  }
  // Sempre soma à lista atual: uma música nova nunca substitui as já escolhidas.
  const addSong = (song: Song) => {
    if (rows.some((r) => r.songId === song.id)) {
      toast.error(`“${song.title}” já está neste repertório.`)
      return
    }
    setRows((prev) => (prev.some((r) => r.songId === song.id) ? prev : [...prev, { key: rowKey(), songId: song.id, songKey: '', link: '', notes: '', singers: [] }]))
    setToAdd('')
    setDirty(true)
  }

  const save = async () => {
    const bad = rows.find((r) => r.link.trim() && !isUrl(r.link))
    if (bad) return toast.error(`Link inválido em “${songMap.get(bad.songId)?.title}”. Use http:// ou https://`)
    setSaving(true)
    try {
      const saved = await api.put<RepertoireItem[]>(`/api/admin/services/${serviceId}/repertoire`, {
        items: rows.map((r) => ({
          songId: r.songId,
          key: r.songKey || null,
          link: r.link,
          notes: r.notes,
          vocalists: r.singers.map((s) => ({ userId: s.userId, key: null })),
        })),
      })
      repertoire.setData(saved)
      singerKeys.reload()
      onSaved()
      toast.success('Repertório salvo.')
    } catch (err) {
      toast.error(errorMessage(err))
    } finally {
      setSaving(false)
    }
  }

  const shortName = (name: string) => {
    const parts = name.split(' ')
    return parts.length > 1 ? `${parts[0]} ${parts[parts.length - 1][0]}.` : name
  }

  return (
    <>
      <div className="flex flex-wrap items-center gap-2 border-b border-slate-100 bg-slate-50/60 px-5 py-3">
        <Select value={toAdd} onChange={(e) => setToAdd(e.target.value)} className="h-10 max-w-xs" aria-label="Música para adicionar">
          <option value="">Escolha uma música do banco</option>
          {songs.data?.filter((s) => !rows.some((r) => r.songId === s.id)).map((s) => <option key={s.id} value={s.id}>{s.title}{s.artist ? ` — ${s.artist}` : ''}</option>)}
        </Select>
        <Button variant="secondary" disabled={!toAdd} onClick={() => { const s = songMap.get(Number(toAdd)); if (s) addSong(s) }}><Plus className="size-4" /> Adicionar</Button>
        <Button variant="ghost" onClick={() => setCreating(true)}>Nova música</Button>
      </div>

      {rows.length === 0 ? (
        <EmptyState icon={<ListMusic className="size-5" />} title="Nenhuma música ainda" description={songs.data?.length ? 'Escolha uma música acima para começar.' : 'Cadastre a primeira música em “Nova música”.'} />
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
                    <span className="tabular w-6 pt-0.5 text-xl font-extrabold text-gold-500">{index + 1}</span>
                    <div className="min-w-0 flex-1 space-y-3">
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div>
                          <p className="font-bold text-navy-900">{song?.title ?? 'Música removida'}</p>
                          <p className="text-sm text-slate-500">{song?.artist ?? ''}{song?.originalKey ? ` · Original em ${song.originalKey}` : ''}</p>
                        </div>
                        <div className="flex gap-1">
                          <Button size="sm" variant="ghost" disabled={index === 0} onClick={() => move(index, -1)} aria-label="Subir"><ArrowUp className="size-4" /></Button>
                          <Button size="sm" variant="ghost" disabled={index === rows.length - 1} onClick={() => move(index, 1)} aria-label="Descer"><ArrowDown className="size-4" /></Button>
                          <Button size="sm" variant="ghost" onClick={() => { setRows((prev) => prev.filter((x) => x.key !== r.key)); setDirty(true) }} aria-label="Remover"><Trash2 className="size-4 text-red-600" /></Button>
                        </div>
                      </div>
                      <div>
                        <p className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-slate-500"><Mic className="size-3.5" /> Quem canta</p>
                        <div className="flex flex-wrap items-center gap-1.5">
                          {/* Um cantor por música; o tom da música é o tom desse cantor. */}
                          {r.singers.slice(0, 1).map((sg) => {
                            const name = singerNames.get(sg.userId) ?? 'Cantor'
                            return (
                              <span key={sg.userId} className="inline-flex h-9 items-center gap-2 rounded-full bg-navy-900 py-1 pr-1 pl-1 text-sm font-semibold text-white">
                                <span className="grid size-7 place-items-center rounded-full bg-white/15 text-xs font-bold">{name.slice(0, 1)}</span>
                                {shortName(name)}
                                <KeyPicker
                                  value={r.songKey}
                                  onChange={(k) => update(r.key, { songKey: k ?? '' })}
                                  label={`Tom de ${name} em ${song?.title ?? 'música'}`}
                                  defaultOpen={openPicker === r.key}
                                  onClose={() => setOpenPicker(null)}
                                />
                                <button
                                  type="button"
                                  onClick={() => update(r.key, { singers: [], songKey: '' })}
                                  className="grid size-6 place-items-center rounded-full text-white/60 hover:bg-white/15 hover:text-white"
                                  aria-label={`Tirar ${name} desta música`}
                                >
                                  <X className="size-3.5" />
                                </button>
                              </span>
                            )
                          })}
                          {vocalOptions.length === 0 ? (
                            r.singers.length === 0 && <span className="text-sm text-slate-400">Nenhum vocal marcou disponibilidade para este culto.</span>
                          ) : (
                            <AddSingerButton
                              label={r.singers.length ? 'Trocar' : 'Escolher cantor'}
                              options={vocalOptions.filter((v) => !r.singers.some((x) => x.userId === v.id))}
                              scaled={scaledVocal}
                              onPick={(v) => {
                                // O tom da música passa a ser o tom deste cantor (banco de músicas).
                                const songKey = rememberedKeys.get(`${r.songId}:${v.id}`) ?? ''
                                update(r.key, { singers: [{ userId: v.id, key: '' }], songKey })
                                if (!songKey) setOpenPicker(r.key)
                              }}
                            />
                          )}
                        </div>
                      </div>
                      <div className="grid gap-2 sm:grid-cols-2">
                        <div className="relative">
                          <Input value={r.link} onChange={(e) => update(r.key, { link: e.target.value })} placeholder={song?.link ? 'Link da música (padrão)' : 'Link de referência'} aria-label="Link" className={r.link || song?.link ? 'h-10 pr-9' : 'h-10'} />
                          {(r.link || song?.link) && isUrl(r.link || song?.link || '') && (
                            <a href={r.link || song?.link || ''} target="_blank" rel="noreferrer" className="absolute top-1/2 right-2.5 -translate-y-1/2 text-navy-600" title={linkLabel(r.link || song?.link || '')}><ExternalLink className="size-4" /></a>
                          )}
                        </div>
                        <Input value={r.notes} onChange={(e) => update(r.key, { notes: e.target.value })} placeholder="Observações" maxLength={500} aria-label="Observações" className="h-10" />
                      </div>
                    </div>
                  </div>
                </motion.li>
              )
            })}
          </AnimatePresence>
        </ol>
      )}

      <div className="sticky bottom-0 flex flex-wrap items-center justify-end gap-2 border-t border-slate-100 bg-white/95 px-5 py-3 backdrop-blur">
        <AnimatePresence>{dirty && <motion.span initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="text-xs font-semibold text-amber-700">Alterações não salvas</motion.span>}</AnimatePresence>
        <Button onClick={save} loading={saving} disabled={!dirty}><Save className="size-4" /> Salvar repertório</Button>
      </div>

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
    </>
  )
}

/** Escolher ou trocar o cantor da música: lista os vocais (escalados no vocal primeiro). */
function AddSingerButton({ options, scaled, onPick, label }: { options: Musician[]; scaled: Set<number>; onPick: (m: Musician) => void; label: string }) {
  const [open, setOpen] = useState(false)
  const button = useRef<HTMLButtonElement>(null)
  if (options.length === 0) return null
  return (
    <>
      <button
        ref={button}
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-haspopup="menu"
        aria-expanded={open}
        className="inline-flex h-9 items-center gap-1 rounded-full border border-dashed border-slate-300 px-3 text-sm font-semibold text-slate-500 transition-colors hover:border-navy-500 hover:text-navy-900"
      >
        {label === 'Trocar' ? <Repeat className="size-4" /> : <Plus className="size-4" />} {label}
      </button>
      <Popover anchor={button} open={open} onClose={() => setOpen(false)} width={240}>
        <p className="px-2.5 pt-1 pb-1.5 text-[11px] font-bold tracking-wider text-slate-400 uppercase">Quem vai cantar?</p>
        {options.map((m) => (
          <button
            key={m.id}
            type="button"
            role="menuitem"
            onClick={() => {
              onPick(m)
              setOpen(false)
            }}
            className="flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-left text-sm text-slate-700 hover:bg-navy-50 hover:text-navy-900 focus:bg-navy-50 focus:outline-none"
          >
            {m.fullName}
            {scaled.has(m.id) && <span className="text-[11px] font-semibold text-gold-600">no vocal</span>}
          </button>
        ))}
      </Popover>
    </>
  )
}
