import { Mail, Pencil, Plus, Search, Users } from 'lucide-react'
import { useEffect, useMemo, useState, type FormEvent } from 'react'
import { toast } from 'sonner'
import { api, ApiError, errorMessage } from '../../api/client'
import type { Instrument, Musician } from '../../api/types'
import { SkillsPicker, SkillTags } from '../../components/shared'
import { Badge, Button, Card, EmptyState, ErrorState, Field, Input, Modal, PageHeader, Select, Spinner, Toggle } from '../../components/ui'
import { useApi } from '../../lib/useApi'

export default function Musicians() {
  const [q, setQ] = useState('')
  const [instrumentId, setInstrumentId] = useState('')
  const [vocal, setVocal] = useState('')
  const [active, setActive] = useState('')
  const query = useMemo(() => {
    const p = new URLSearchParams()
    if (instrumentId) p.set('instrumentId', instrumentId)
    if (vocal) p.set('vocal', vocal)
    if (active) p.set('active', active)
    return p.toString()
  }, [instrumentId, vocal, active])
  const { data, error, loading, reload, setData } = useApi<Musician[]>(`/api/admin/musicians?${query}`)
  const instruments = useApi<Instrument[]>('/api/admin/instruments')
  const [editing, setEditing] = useState<Musician | 'new' | null>(null)

  const filtered = (data ?? []).filter((m) => {
    const t = q.trim().toLowerCase()
    return !t || m.fullName.toLowerCase().includes(t) || m.email.toLowerCase().includes(t)
  })

  const toggleActive = async (m: Musician) => {
    try {
      const updated = await api.patch<Musician>(`/api/admin/musicians/${m.id}/active`, { active: !m.active })
      setData((list) => list?.map((x) => (x.id === m.id ? updated : x)) ?? null)
      toast.success(updated.active ? `${m.fullName} foi reativado.` : `${m.fullName} foi desativado.`)
    } catch (err) {
      toast.error(errorMessage(err))
    }
  }

  return (
    <>
      <PageHeader title="Músicos" description="Cadastre, edite e ative ou desative os integrantes do ministério." actions={<Button onClick={() => setEditing('new')}><Plus className="size-4" /> Novo músico</Button>} />
      <Card className="mb-4 grid gap-3 p-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="relative">
          <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-slate-400" />
          <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Buscar por nome ou e-mail" className="pl-9" aria-label="Buscar" />
        </div>
        <Select value={instrumentId} onChange={(e) => setInstrumentId(e.target.value)} aria-label="Instrumento">
          <option value="">Todos os instrumentos</option>
          {instruments.data?.map((i) => <option key={i.id} value={i.id}>{i.name}</option>)}
        </Select>
        <Select value={vocal} onChange={(e) => setVocal(e.target.value)} aria-label="Vocal">
          <option value="">Vocal: todos</option>
          <option value="true">Participa do vocal</option>
          <option value="false">Não participa do vocal</option>
        </Select>
        <Select value={active} onChange={(e) => setActive(e.target.value)} aria-label="Status">
          <option value="">Status: todos</option>
          <option value="true">Ativos</option>
          <option value="false">Inativos</option>
        </Select>
      </Card>

      <Card className="overflow-hidden">
        {loading && !data ? (
          <Spinner />
        ) : error ? (
          <div className="p-5"><ErrorState message={error} onRetry={reload} /></div>
        ) : filtered.length === 0 ? (
          <EmptyState icon={<Users className="size-5" />} title="Nenhum músico encontrado" description="Ajuste os filtros ou cadastre um novo músico." />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-100 bg-slate-50/70 text-xs font-semibold tracking-wide text-slate-500 uppercase">
                <tr>
                  <th className="px-5 py-3">Músico</th>
                  <th className="px-5 py-3">Habilidades</th>
                  <th className="px-5 py-3">Status</th>
                  <th className="px-5 py-3 text-right">Ações</th>
                </tr>
              </thead>
              <tbody className="stagger divide-y divide-slate-100">
                {filtered.map((m) => (
                  <tr key={m.id} className={m.active ? '' : 'bg-slate-50/50'}>
                    <td className="px-5 py-3">
                      <p className={m.active ? 'font-medium text-navy-900' : 'font-medium text-slate-400'}>{m.fullName}</p>
                      <p className="flex items-center gap-1 text-xs text-slate-500"><Mail className="size-3" /> {m.email}</p>
                    </td>
                    <td className="px-5 py-3"><SkillTags instruments={m.instruments} singsVocal={m.singsVocal} /></td>
                    <td className="px-5 py-3">
                      <div className="flex items-center gap-2">
                        <Toggle checked={m.active} onChange={() => toggleActive(m)} label={m.active ? 'Desativar músico' : 'Ativar músico'} />
                        {m.active ? <Badge tone="green">Ativo</Badge> : <Badge tone="slate">Inativo</Badge>}
                      </div>
                    </td>
                    <td className="px-5 py-3 text-right">
                      <Button size="sm" variant="ghost" onClick={() => setEditing(m)}><Pencil className="size-4" /> Editar</Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      {editing && (
        <MusicianForm
          musician={editing === 'new' ? null : editing}
          instruments={(instruments.data ?? []).filter((i) => i.active || (editing !== 'new' && editing.instruments.some((x) => x.id === i.id)))}
          onClose={() => setEditing(null)}
          onSaved={() => {
            setEditing(null)
            reload()
          }}
        />
      )}
    </>
  )
}

function MusicianForm({ musician, instruments, onClose, onSaved }: { musician: Musician | null; instruments: Instrument[]; onClose: () => void; onSaved: () => void }) {
  const [form, setForm] = useState({ fullName: '', email: '', password: '', phone: '' })
  const [selected, setSelected] = useState<number[]>([])
  const [singsVocal, setSingsVocal] = useState(false)
  const [active, setActive] = useState(true)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    if (!musician) return
    setForm({ fullName: musician.fullName, email: musician.email, password: '', phone: musician.phone ?? '' })
    setSelected(musician.instruments.map((i) => i.id))
    setSingsVocal(musician.singsVocal)
    setActive(musician.active)
  }, [musician])

  const submit = async (e?: FormEvent) => {
    e?.preventDefault()
    const errs: Record<string, string> = {}
    if (!form.fullName.trim()) errs.fullName = 'Informe o nome completo.'
    if (!/^\S+@\S+\.\S+$/.test(form.email.trim())) errs.email = 'Informe um e-mail válido.'
    if (!musician && form.password.length < 6) errs.password = 'A senha deve ter pelo menos 6 caracteres.'
    if (musician && form.password && form.password.length < 6) errs.password = 'A senha deve ter pelo menos 6 caracteres.'
    setErrors(errs)
    if (Object.keys(errs).length) return
    setSaving(true)
    const body = { ...form, password: form.password || null, instrumentIds: selected, singsVocal, active }
    try {
      if (musician) await api.put(`/api/admin/musicians/${musician.id}`, body)
      else await api.post('/api/admin/musicians', body)
      toast.success(musician ? 'Músico atualizado.' : 'Músico cadastrado.')
      onSaved()
    } catch (err) {
      if (err instanceof ApiError) setErrors(err.fieldErrors)
      toast.error(errorMessage(err))
    } finally {
      setSaving(false)
    }
  }

  return (
    <Modal
      open
      onClose={onClose}
      title={musician ? 'Editar músico' : 'Novo músico'}
      wide
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>Cancelar</Button>
          <Button onClick={() => submit()} loading={saving}>Salvar</Button>
        </>
      }
    >
      <form onSubmit={submit} className="space-y-4" noValidate>
        <Field label="Nome completo" htmlFor="m-name" error={errors.fullName}>
          <Input id="m-name" value={form.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })} invalid={!!errors.fullName} />
        </Field>
        <div className="stagger grid gap-4 sm:grid-cols-2">
          <Field label="E-mail" htmlFor="m-email" error={errors.email}>
            <Input id="m-email" type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} invalid={!!errors.email} />
          </Field>
          <Field label="Telefone (opcional)" htmlFor="m-phone">
            <Input id="m-phone" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
          </Field>
        </div>
        <Field label={musician ? 'Nova senha (opcional)' : 'Senha'} htmlFor="m-pass" error={errors.password} hint={musician ? 'Deixe em branco para manter a senha atual.' : undefined}>
          <Input id="m-pass" type="password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} invalid={!!errors.password} autoComplete="new-password" />
        </Field>
        <div className="rounded-xl bg-slate-50 p-4">
          <SkillsPicker instruments={instruments} selected={selected} onChange={setSelected} singsVocal={singsVocal} onVocalChange={setSingsVocal} />
        </div>
        <div className="flex items-center gap-3">
          <Toggle checked={active} onChange={setActive} label="Cadastro ativo" />
          <span className="text-sm text-slate-700">Cadastro {active ? 'ativo' : 'inativo'}</span>
        </div>
        <button type="submit" className="hidden" />
      </form>
    </Modal>
  )
}
