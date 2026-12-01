import { ExternalLink, Mic, Music4, Pencil, Plus, Search, Trash2 } from 'lucide-react'
import { useEffect, useRef, useState, type FormEvent } from 'react'
import { toast } from 'sonner'
import { api, ApiError, errorMessage } from '../../api/client'
import type { Musician, Song } from '../../api/types'
import { KeyPicker, SingerKeyChip } from '../../components/KeyPicker'
import { Popover } from '../../components/Popover'
import { Button, Card, EmptyState, ErrorState, Field, Input, Modal, PageHeader, Spinner, Textarea } from '../../components/ui'
import { isUrl, linkLabel } from '../../lib/format'
import { useApi } from '../../lib/useApi'

export default function Songs() {
  const [q, setQ] = useState('')
  const [debounced, setDebounced] = useState('')
  useEffect(() => {
    const t = setTimeout(() => setDebounced(q.trim()), 250)
    return () => clearTimeout(t)
  }, [q])
  const { data, error, loading, reload } = useApi<Song[]>(`/api/admin/songs?q=${encodeURIComponent(debounced)}`)
  const [editing, setEditing] = useState<Song | 'new' | null>(null)
  const [deleting, setDeleting] = useState<Song | null>(null)
  const [busy, setBusy] = useState(false)
  const vocalists = useApi<Musician[]>('/api/admin/musicians?vocal=true&active=true')

  const remove = async () => {
    if (!deleting) return
    setBusy(true)
    try {
      await api.delete(`/api/admin/songs/${deleting.id}`)
      toast.success('Música excluída.')
      setDeleting(null)
      reload()
    } catch (err) {
      toast.error(errorMessage(err))
    } finally {
      setBusy(false)
    }
  }

  return (
    <>
      <PageHeader title="Banco de músicas" description="Músicas reutilizadas nos repertórios dos cultos." actions={<Button onClick={() => setEditing('new')}><Plus className="size-4" /> Nova música</Button>} />
      <div className="relative mb-4 max-w-md">
        <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-slate-400" />
        <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Pesquisar por nome ou artista" className="pl-9" aria-label="Pesquisar músicas" />
      </div>
      <Card className="overflow-hidden">
        {loading && !data ? (
          <Spinner />
        ) : error ? (
          <div className="p-5"><ErrorState message={error} onRetry={reload} /></div>
        ) : !data?.length ? (
          <EmptyState icon={<Music4 className="size-5" />} title={debounced ? 'Nenhuma música encontrada' : 'Nenhuma música cadastrada'} />
        ) : (
          <ul className="stagger divide-y divide-slate-100">
            {data.map((s) => (
              <li key={s.id} className="px-5 py-4">
                <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
                  <div className="min-w-48 flex-1">
                    <p className="font-bold text-navy-900">{s.title}</p>
                    <p className="text-sm text-slate-500">{s.artist ?? 'Artista não informado'}{s.originalKey ? ` · Original em ${s.originalKey}` : ''}</p>
                    {s.notes && <p className="mt-1 text-xs text-slate-500">{s.notes}</p>}
                  </div>
                  {s.link && (
                    <a href={s.link} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-sm font-medium text-navy-700 hover:underline">
                      <ExternalLink className="size-3.5" /> {linkLabel(s.link)}
                    </a>
                  )}
                  <div className="flex gap-1">
                    <Button size="sm" variant="ghost" onClick={() => setEditing(s)}><Pencil className="size-4" /> Editar</Button>
                    <Button size="sm" variant="ghost" onClick={() => setDeleting(s)} aria-label={`Excluir ${s.title}`}><Trash2 className="size-4 text-red-600" /></Button>
                  </div>
                </div>
                <SingerKeys song={s} singers={vocalists.data ?? []} onChanged={reload} />
              </li>
            ))}
          </ul>
        )}
      </Card>
      {editing && <SongForm song={editing === 'new' ? null : editing} onClose={() => setEditing(null)} onSaved={() => { setEditing(null); reload() }} />}
      <Modal
        open={!!deleting}
        onClose={() => setDeleting(null)}
        title="Excluir música"
        footer={<><Button variant="secondary" onClick={() => setDeleting(null)}>Cancelar</Button><Button variant="danger" onClick={remove} loading={busy}>Excluir</Button></>}
      >
        <p className="text-sm text-slate-700">Excluir <strong>{deleting?.title}</strong> do banco de músicas? Esta ação não pode ser desfeita.</p>
      </Modal>
    </>
  )
}

export function SongForm({ song, onClose, onSaved }: { song: Song | null; onClose: () => void; onSaved: (s: Song) => void }) {
  const [form, setForm] = useState({ title: song?.title ?? '', artist: song?.artist ?? '', originalKey: song?.originalKey ?? '', link: song?.link ?? '', notes: song?.notes ?? '' })
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [saving, setSaving] = useState(false)
  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setForm({ ...form, [k]: e.target.value })

  const submit = async (e?: FormEvent) => {
    e?.preventDefault()
    const errs: Record<string, string> = {}
    if (!form.title.trim()) errs.title = 'Informe o nome da música.'
    if (form.link.trim() && !isUrl(form.link)) errs.link = 'Use um endereço começando com http:// ou https://'
    setErrors(errs)
    if (Object.keys(errs).length) return
    setSaving(true)
    try {
      const saved = song ? await api.put<Song>(`/api/admin/songs/${song.id}`, form) : await api.post<Song>('/api/admin/songs', form)
      toast.success(song ? 'Música atualizada.' : 'Música cadastrada.')
      onSaved(saved)
    } catch (err) {
      if (err instanceof ApiError) setErrors(err.fieldErrors)
      toast.error(errorMessage(err))
    } finally {
      setSaving(false)
    }
  }

  return (
    <Modal open onClose={onClose} title={song ? 'Editar música' : 'Nova música'} footer={<><Button variant="secondary" onClick={onClose}>Cancelar</Button><Button onClick={() => submit()} loading={saving}>Salvar</Button></>}>
      <form onSubmit={submit} className="space-y-4" noValidate>
        <Field label="Nome da música" htmlFor="s-title" error={errors.title}>
          <Input id="s-title" value={form.title} onChange={set('title')} invalid={!!errors.title} autoFocus />
        </Field>
        <div className="grid gap-4 sm:grid-cols-[1fr_180px]">
          <Field label="Artista ou banda (opcional)" htmlFor="s-artist">
            <Input id="s-artist" value={form.artist} onChange={set('artist')} />
          </Field>
          <Field label="Tom original" htmlFor="s-key">
            {/* Seleção entre os tons existentes (12 notas, maior ou menor): não aceita texto livre. */}
            <div id="s-key" className="flex h-11 items-center gap-2 rounded-xl bg-white px-3 ring-1 ring-slate-200 ring-inset">
              <KeyPicker value={form.originalKey} onChange={(k) => setForm({ ...form, originalKey: k ?? '' })} label="Tom original" />
              <span className="text-xs text-slate-400">{form.originalKey ? 'Clique para trocar' : 'Escolher'}</span>
            </div>
          </Field>
        </div>
        <Field label="Link (YouTube, Spotify...)" htmlFor="s-link" error={errors.link}>
          <Input id="s-link" value={form.link} onChange={set('link')} invalid={!!errors.link} placeholder="https://" />
        </Field>
        <Field label="Observações (opcional)" htmlFor="s-notes">
          <Textarea id="s-notes" rows={3} value={form.notes} onChange={set('notes')} maxLength={500} />
        </Field>
        <button type="submit" className="hidden" />
      </form>
    </Modal>
  )
}

/** Tom de cada cantor nesta música: vale para qualquer culto. */
function SingerKeys({ song, singers, onChanged }: { song: Song; singers: Musician[]; onChanged: () => void }) {
  const [adding, setAdding] = useState(false)
  const addButton = useRef<HTMLButtonElement>(null)
  const [pending, setPending] = useState<Musician | null>(null)
  const without = singers.filter((m) => !song.singerKeys.some((k) => k.userId === m.id))

  const save = async (userId: number, name: string, key: string | null) => {
    try {
      await api.put(`/api/admin/songs/${song.id}/singer-keys/${userId}`, { key })
      toast.success(key ? `${name}: ${song.title} em ${key}.` : `Tom de ${name} removido.`)
      onChanged()
    } catch (err) {
      toast.error(errorMessage(err))
    }
  }

  return (
    <div className="mt-3 flex flex-wrap items-center gap-1.5">
      <span className="mr-1 flex items-center gap-1 text-xs font-semibold text-slate-500"><Mic className="size-3.5" /> Tons</span>
      {song.singerKeys.length === 0 && !pending && <span className="text-xs text-slate-400">Nenhum cantor com tom definido.</span>}
      {song.singerKeys.map((k) => (
        <SingerKeyChip key={k.userId} name={k.fullName.split(' ')[0]} value={k.key} onKeyChange={(key) => save(k.userId, k.fullName, key)} />
      ))}
      {pending && (
        <SingerKeyChip
          name={pending.fullName.split(' ')[0]}
          value={null}
          defaultOpen
          onClose={() => setPending(null)}
          onKeyChange={(key) => key && save(pending.id, pending.fullName, key)}
        />
      )}
      {without.length > 0 && (
        <>
          <button
            ref={addButton}
            type="button"
            onClick={() => setAdding((v) => !v)}
            aria-haspopup="menu"
            aria-expanded={adding}
            className="inline-flex h-9 items-center gap-1 rounded-full border border-dashed border-slate-300 px-3 text-xs font-semibold text-slate-500 hover:border-navy-500 hover:text-navy-900"
          >
            <Plus className="size-3.5" /> Tom de cantor
          </button>
          <Popover anchor={addButton} open={adding} onClose={() => setAdding(false)} width={220}>
            <p className="px-2.5 pt-1 pb-1.5 text-[11px] font-bold tracking-wider text-slate-400 uppercase">Escolha o cantor</p>
            {without.map((m) => (
              <button
                key={m.id}
                type="button"
                role="menuitem"
                onClick={() => {
                  setPending(m)
                  setAdding(false)
                }}
                className="block w-full rounded-lg px-2.5 py-2 text-left text-sm text-slate-700 hover:bg-navy-50 hover:text-navy-900 focus:bg-navy-50 focus:outline-none"
              >
                {m.fullName}
              </button>
            ))}
          </Popover>
        </>
      )}
    </div>
  )
}
