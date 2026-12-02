import { Check, Copy, KeyRound, Mail, MessageCircle, Pencil, Search, UserPlus, Users } from 'lucide-react'
import { useEffect, useMemo, useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { toast } from 'sonner'
import { api, ApiError, errorMessage } from '../../api/client'
import type { Instrument, Musician } from '../../api/types'
import { SkillsPicker, SkillTags } from '../../components/shared'
import { Badge, Button, Card, EmptyState, ErrorState, Field, Input, Modal, PageHeader, Select, Spinner, Toggle } from '../../components/ui'
import { useApi } from '../../lib/useApi'

export default function Musicians() {
  const [q, setQ] = useState('')
  const [instrumentId, setInstrumentId] = useState('')
  const [active, setActive] = useState('')
  const query = useMemo(() => {
    const p = new URLSearchParams()
    if (instrumentId) p.set('instrumentId', instrumentId)
    if (active) p.set('active', active)
    return p.toString()
  }, [instrumentId, active])
  const { data, error, loading, reload, setData } = useApi<Musician[]>(`/api/admin/musicians?${query}`)
  const instruments = useApi<Instrument[]>('/api/admin/instruments')
  const [editing, setEditing] = useState<Musician | null>(null)
  const [resetFor, setResetFor] = useState<Musician | null>(null)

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
      <PageHeader
        title="Músicos"
        description="Os músicos entram pelo link de convite da banda. Aqui você ajusta os dados e ativa ou desativa cada um."
        actions={<Link to="/admin/banda"><Button variant="gold"><UserPlus className="size-4" /> Convidar músicos</Button></Link>}
      />
      <Card className="mb-4 grid gap-3 p-4 sm:grid-cols-3">
        <div className="relative">
          <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-slate-400" />
          <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Buscar por nome ou e-mail" className="pl-9" aria-label="Buscar" />
        </div>
        <Select value={instrumentId} onChange={(e) => setInstrumentId(e.target.value)} aria-label="Instrumento">
          <option value="">Todos os instrumentos</option>
          {instruments.data?.map((i) => <option key={i.id} value={i.id}>{i.name}</option>)}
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
          <EmptyState
            icon={<Users className="size-5" />}
            title={data?.length ? 'Nenhum músico com esses filtros' : 'Nenhum músico ainda'}
            description={data?.length ? 'Ajuste os filtros.' : 'Envie o link de convite da banda para os músicos se cadastrarem.'}
            action={!data?.length && <Link to="/admin/banda"><Button size="sm">Ver link de convite</Button></Link>}
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-100 bg-slate-50/70 text-xs font-semibold tracking-wide text-slate-500 uppercase">
                <tr>
                  <th className="px-5 py-3">Músico</th>
                  <th className="px-5 py-3">Toca / canta</th>
                  <th className="px-5 py-3">Status</th>
                  <th className="px-5 py-3 text-right">Ações</th>
                </tr>
              </thead>
              <tbody className="stagger divide-y divide-slate-100">
                {filtered.map((m) => (
                  <tr key={m.id} className={m.active ? '' : 'bg-slate-50/50'}>
                    <td className="px-5 py-3">
                      <p className={m.active ? 'font-semibold text-navy-900' : 'font-semibold text-slate-400'}>{m.fullName}</p>
                      <p className="flex items-center gap-1 text-xs text-slate-500"><Mail className="size-3" /> {m.email}</p>
                    </td>
                    <td className="px-5 py-3"><SkillTags instruments={m.instruments} /></td>
                    <td className="px-5 py-3">
                      <div className="flex items-center gap-2">
                        <Toggle checked={m.active} onChange={() => toggleActive(m)} label={m.active ? 'Desativar músico' : 'Ativar músico'} />
                        {m.active ? <Badge tone="green">Ativo</Badge> : <Badge tone="slate">Inativo</Badge>}
                      </div>
                    </td>
                    <td className="px-5 py-3 text-right">
                      <div className="flex justify-end gap-1">
                        <Button size="sm" variant="ghost" onClick={() => setResetFor(m)} disabled={!m.active} title={m.active ? 'Gerar link de nova senha' : 'Reative o músico para gerar o link'}><KeyRound className="size-4" /> Nova senha</Button>
                        <Button size="sm" variant="ghost" onClick={() => setEditing(m)}><Pencil className="size-4" /> Editar</Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      {resetFor && <ResetLinkModal musician={resetFor} onClose={() => setResetFor(null)} />}

      {editing && (
        <MusicianForm
          musician={editing}
          instruments={(instruments.data ?? []).filter((i) => i.active || editing.instruments.some((x) => x.id === i.id))}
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

function MusicianForm({ musician, instruments, onClose, onSaved }: { musician: Musician; instruments: Instrument[]; onClose: () => void; onSaved: () => void }) {
  const [form, setForm] = useState({ fullName: '', email: '', phone: '' })
  const [selected, setSelected] = useState<number[]>([])
  const [active, setActive] = useState(true)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    setForm({ fullName: musician.fullName, email: musician.email, phone: musician.phone ?? '' })
    setSelected(musician.instruments.map((i) => i.id))
    setActive(musician.active)
  }, [musician])

  const submit = async (e?: FormEvent) => {
    e?.preventDefault()
    const errs: Record<string, string> = {}
    if (!form.fullName.trim()) errs.fullName = 'Informe o nome completo.'
    if (!/^\S+@\S+\.\S+$/.test(form.email.trim())) errs.email = 'Informe um e-mail válido.'
    setErrors(errs)
    if (Object.keys(errs).length) return
    setSaving(true)
    try {
      await api.put(`/api/admin/musicians/${musician.id}`, { ...form, instrumentIds: selected, active })
      toast.success('Músico atualizado.')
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
      title="Editar músico"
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
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="E-mail" htmlFor="m-email" error={errors.email}>
            <Input id="m-email" type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} invalid={!!errors.email} />
          </Field>
          <Field label="Telefone (opcional)" htmlFor="m-phone">
            <Input id="m-phone" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
          </Field>
        </div>
        <div className="rounded-2xl bg-slate-50 p-4">
          <SkillsPicker instruments={instruments} selected={selected} onChange={setSelected} />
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

/** Gera o link de nova senha e oferece copiar ou enviar pelo WhatsApp. */
function ResetLinkModal({ musician, onClose }: { musician: Musician; onClose: () => void }) {
  const [link, setLink] = useState<{ url: string; expiresAt: string } | null>(null)
  const [loading, setLoading] = useState(false)
  const [copied, setCopied] = useState(false)
  const firstName = musician.fullName.split(' ')[0]

  const generate = async () => {
    setLoading(true)
    try {
      const r = await api.post<{ token: string; expiresAt: string }>(`/api/admin/musicians/${musician.id}/password-reset`)
      setLink({ url: `${window.location.origin}/redefinir-senha#${r.token}`, expiresAt: r.expiresAt })
    } catch (err) {
      toast.error(errorMessage(err))
    } finally {
      setLoading(false)
    }
  }

  const copy = async () => {
    if (!link) return
    try {
      await navigator.clipboard.writeText(link.url)
      setCopied(true)
      setTimeout(() => setCopied(false), 1800)
    } catch {
      toast.error('Não foi possível copiar. Selecione o link e copie manualmente.')
    }
  }

  const until = link ? new Date(link.expiresAt).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }) : ''
  const message = link ? encodeURIComponent(`Olá, ${firstName}! Use este link para criar uma nova senha da escala de louvor (vale até ${until}): ${link.url}`) : ''

  return (
    <Modal
      open
      onClose={onClose}
      title="Link de nova senha"
      footer={
        link ? (
          <Button variant="secondary" onClick={onClose}>Fechar</Button>
        ) : (
          <>
            <Button variant="secondary" onClick={onClose}>Cancelar</Button>
            <Button onClick={generate} loading={loading}><KeyRound className="size-4" /> Gerar link</Button>
          </>
        )
      }
    >
      {!link ? (
        <div className="space-y-2 text-sm text-slate-700">
          <p>Gerar um link para <strong>{musician.fullName}</strong> criar uma nova senha?</p>
          <p className="text-slate-500">O link vale por 24 horas e funciona uma única vez. Se já existir um link anterior, ele deixa de valer.</p>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="flex items-center gap-2 rounded-xl bg-slate-50 p-1.5 pl-4 ring-1 ring-slate-200">
            <p className="min-w-0 flex-1 truncate font-mono text-sm text-navy-800">{link.url}</p>
            <Button size="sm" variant={copied ? 'secondary' : 'primary'} onClick={copy} className="w-28">
              {copied ? <><Check className="size-4 text-emerald-600" /> Copiado</> : <><Copy className="size-4" /> Copiar</>}
            </Button>
          </div>
          <a href={`https://wa.me/?text=${message}`} target="_blank" rel="noreferrer" className="block">
            <Button variant="secondary" className="w-full" tabIndex={-1}><MessageCircle className="size-4 text-emerald-600" /> Enviar para {firstName} pelo WhatsApp</Button>
          </a>
          <p className="text-xs text-slate-500">Válido até {until}. Ao criar a nova senha, o link deixa de funcionar.</p>
        </div>
      )}
    </Modal>
  )
}
