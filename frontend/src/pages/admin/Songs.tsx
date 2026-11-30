import { ExternalLink, Music4, Pencil, Plus, Search, Trash2 } from 'lucide-react'
import { useEffect, useState, type FormEvent } from 'react'
import { toast } from 'sonner'
import { api, ApiError, errorMessage } from '../../api/client'
import type { Song } from '../../api/types'
import { Badge, Button, Card, EmptyState, ErrorState, Field, Input, Modal, PageHeader, Spinner, Textarea } from '../../components/ui'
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
              <li key={s.id} className="flex flex-wrap items-center gap-x-4 gap-y-2 px-5 py-3">
                <div className="min-w-48 flex-1">
                  <p className="font-medium text-navy-900">{s.title}</p>
                  <p className="text-sm text-slate-500">{s.artist ?? 'Artista não informado'}</p>
                  {s.notes && <p className="mt-1 text-xs text-slate-500">{s.notes}</p>}
                </div>
                {s.originalKey && <Badge tone="navy">Tom original: {s.originalKey}</Badge>}
                {s.link && (
                  <a href={s.link} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-sm font-medium text-navy-700 hover:underline">
                    <ExternalLink className="size-3.5" /> {linkLabel(s.link)}
                  </a>
                )}
                <div className="flex gap-1">
                  <Button size="sm" variant="ghost" onClick={() => setEditing(s)}><Pencil className="size-4" /> Editar</Button>
                  <Button size="sm" variant="ghost" onClick={() => setDeleting(s)} aria-label={`Excluir ${s.title}`}><Trash2 className="size-4 text-red-600" /></Button>
                </div>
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
        <div className="grid gap-4 sm:grid-cols-[1fr_120px]">
          <Field label="Artista ou banda (opcional)" htmlFor="s-artist">
            <Input id="s-artist" value={form.artist} onChange={set('artist')} />
          </Field>
          <Field label="Tom original" htmlFor="s-key">
            <Input id="s-key" value={form.originalKey} onChange={set('originalKey')} maxLength={10} placeholder="Ex.: G" />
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
