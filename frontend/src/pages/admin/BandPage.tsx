import { Check, Copy, Link2, MessageCircle, Pencil, RefreshCw, Sparkles, Users } from 'lucide-react'
import { AnimatePresence, motion } from 'motion/react'
import { useState, type FormEvent } from 'react'
import { toast } from 'sonner'
import { api, errorMessage } from '../../api/client'
import { useBand } from '../../auth/BandContext'
import { Hero } from '../../components/Hero'
import { EASE, FadeIn } from '../../components/motion'
import { Badge, Button, Card, CardHeader, ErrorState, Field, Input, Modal, Spinner, Toggle } from '../../components/ui'
import { useApi } from '../../lib/useApi'

interface Band {
  id: number
  name: string
  inviteCode: string
  inviteActive: boolean
  memberCount: number
  createdAt: string
}

export function inviteUrl(code: string) {
  return `${window.location.origin}/convite/${code}`
}

export default function BandPage() {
  const { data, setData, error, loading, reload } = useApi<{ exists: boolean; band: Band | null }>('/api/admin/band')
  const band = useBand()

  if (loading && !data) return <Spinner rows={2} />
  if (error) return <ErrorState message={error} onRetry={reload} />
  if (!data) return null

  const update = (b: Band) => {
    setData({ exists: true, band: b })
    band.reload()
  }

  return data.exists && data.band ? <BandSettings band={data.band} onChange={update} /> : <CreateBand onCreated={update} />
}

function CreateBand({ onCreated }: { onCreated: (b: Band) => void }) {
  const [name, setName] = useState('')
  const [saving, setSaving] = useState(false)
  const submit = async (e: FormEvent) => {
    e.preventDefault()
    if (!name.trim()) return toast.error('Informe o nome da banda.')
    setSaving(true)
    try {
      onCreated(await api.post<Band>('/api/admin/band', { name: name.trim() }))
      toast.success('Banda criada! Agora envie o link de convite aos músicos.')
    } catch (err) {
      toast.error(errorMessage(err))
    } finally {
      setSaving(false)
    }
  }
  return (
    <>
      <Hero eyebrow="Primeiro passo" title="Crie a banda da sua igreja" subtitle="O nome aparece no painel de todos os integrantes e no link de convite enviado aos músicos." />
      <FadeIn delay={0.1}>
        <Card className="mx-auto max-w-xl p-6 sm:p-8">
          <form onSubmit={submit} className="space-y-5">
            <Field label="Nome da banda" htmlFor="band-name" hint="Ex.: Sara Nossa Terra Taquara">
              <Input id="band-name" value={name} onChange={(e) => setName(e.target.value)} maxLength={120} placeholder="Nome da igreja ou do ministério" autoFocus />
            </Field>
            <AnimatePresence>
              {name.trim() && (
                <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }} transition={{ duration: 0.25, ease: EASE }} className="overflow-hidden">
                  <p className="mb-2 text-xs font-semibold text-slate-500">Prévia do painel</p>
                  <div className="rounded-2xl bg-navy-900 px-5 py-4 text-white">
                    <p className="text-[11px] font-bold tracking-[0.16em] text-gold-300 uppercase">Ministério de louvor</p>
                    <p className="mt-1 text-xl font-extrabold">{name}</p>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
            <Button type="submit" size="lg" variant="gold" loading={saving} className="w-full">
              <Sparkles className="size-4" /> Criar banda
            </Button>
          </form>
        </Card>
      </FadeIn>
    </>
  )
}

function BandSettings({ band, onChange }: { band: Band; onChange: (b: Band) => void }) {
  const [editing, setEditing] = useState(false)
  const [name, setName] = useState(band.name)
  const [saving, setSaving] = useState(false)
  const [copied, setCopied] = useState(false)
  const [confirmRegen, setConfirmRegen] = useState(false)
  const [busy, setBusy] = useState(false)
  const url = inviteUrl(band.inviteCode)

  const rename = async () => {
    if (!name.trim()) return toast.error('Informe o nome da banda.')
    setSaving(true)
    try {
      onChange(await api.put<Band>('/api/admin/band', { name: name.trim() }))
      setEditing(false)
      toast.success('Nome da banda atualizado.')
    } catch (err) {
      toast.error(errorMessage(err))
    } finally {
      setSaving(false)
    }
  }

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(url)
      setCopied(true)
      setTimeout(() => setCopied(false), 1800)
    } catch {
      toast.error('Não foi possível copiar. Selecione o link e copie manualmente.')
    }
  }

  const setActive = async (active: boolean) => {
    try {
      onChange(await api.put<Band>('/api/admin/band/invite', { active }))
      toast.success(active ? 'Link de convite ativado.' : 'Link de convite desativado. Ninguém novo consegue se cadastrar.')
    } catch (err) {
      toast.error(errorMessage(err))
    }
  }

  const regenerate = async () => {
    setBusy(true)
    try {
      onChange(await api.post<Band>('/api/admin/band/invite/regenerate'))
      setConfirmRegen(false)
      toast.success('Novo link gerado. O link anterior não funciona mais.')
    } catch (err) {
      toast.error(errorMessage(err))
    } finally {
      setBusy(false)
    }
  }

  const whatsappText = encodeURIComponent(`Olá! Você foi convidado para a escala de louvor da banda ${band.name}. Crie seu acesso por este link: ${url}`)

  return (
    <>
      <Hero eyebrow="Minha banda" title={band.name} subtitle="Gerencie o nome da banda e os acessos dos músicos.">
        <div className="flex items-center gap-3 rounded-2xl bg-white/10 px-4 py-3 ring-1 ring-white/15 backdrop-blur">
          <Users className="size-5 text-gold-300" />
          <div>
            <p className="tabular text-2xl leading-none font-extrabold">{band.memberCount}</p>
            <p className="text-xs text-navy-100/70">músicos na banda</p>
          </div>
        </div>
      </Hero>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
        {/* minmax(0, …) e min-w-0: o link de convite (sem quebra) não alarga a coluna. */}
        <FadeIn delay={0.05} className="min-w-0">
          <Card className="overflow-hidden">
            <CardHeader
              title={<span className="flex items-center gap-2"><Link2 className="size-4 text-navy-600" /> Link de convite</span>}
              description="Envie aos músicos. Pelo link eles criam o próprio acesso e já entram na banda."
              action={band.inviteActive ? <Badge tone="green">Ativo</Badge> : <Badge tone="red">Desativado</Badge>}
            />
            <div className="space-y-4 p-5">
              <div className={band.inviteActive ? '' : 'opacity-50'}>
                <div className="flex items-center gap-2 rounded-xl bg-slate-50 p-1.5 pl-4 ring-1 ring-slate-200">
                  <p className="min-w-0 flex-1 truncate font-mono text-sm text-navy-800">{url}</p>
                  <Button size="sm" variant={copied ? 'secondary' : 'primary'} onClick={copy} disabled={!band.inviteActive} className="w-28">
                    <AnimatePresence mode="wait" initial={false}>
                      <motion.span key={copied ? 'ok' : 'copy'} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} transition={{ duration: 0.15 }} className="flex items-center gap-1.5">
                        {copied ? <><Check className="size-4 text-emerald-600" /> Copiado</> : <><Copy className="size-4" /> Copiar</>}
                      </motion.span>
                    </AnimatePresence>
                  </Button>
                </div>
              </div>
              <div className="flex flex-wrap gap-2">
                <a href={`https://wa.me/?text=${whatsappText}`} target="_blank" rel="noreferrer" aria-disabled={!band.inviteActive} className={band.inviteActive ? '' : 'pointer-events-none opacity-50'}>
                  <Button variant="secondary" tabIndex={-1}><MessageCircle className="size-4 text-emerald-600" /> Enviar pelo WhatsApp</Button>
                </a>
                <Button variant="ghost" onClick={() => setConfirmRegen(true)}><RefreshCw className="size-4" /> Gerar novo link</Button>
              </div>
              <div className="flex items-center justify-between gap-4 rounded-xl bg-slate-50 px-4 py-3">
                <div>
                  <p className="text-sm font-semibold text-navy-900">Aceitar novos cadastros</p>
                  <p className="text-xs text-slate-500">Desative para impedir novos cadastros pelo link.</p>
                </div>
                <Toggle checked={band.inviteActive} onChange={setActive} label="Ativar ou desativar o link de convite" />
              </div>
            </div>
          </Card>
        </FadeIn>

        <FadeIn delay={0.12} className="min-w-0">
          <Card>
            <CardHeader title="Nome da banda" description="Aparece no painel, no login e no convite." />
            <div className="p-5">
              <AnimatePresence mode="wait" initial={false}>
                {editing ? (
                  <motion.div key="edit" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="space-y-3">
                    <Input value={name} onChange={(e) => setName(e.target.value)} maxLength={120} autoFocus aria-label="Nome da banda" />
                    <div className="flex justify-end gap-2">
                      <Button variant="secondary" size="sm" onClick={() => { setName(band.name); setEditing(false) }}>Cancelar</Button>
                      <Button size="sm" onClick={rename} loading={saving}>Salvar</Button>
                    </div>
                  </motion.div>
                ) : (
                  <motion.div key="view" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="flex items-center justify-between gap-3">
                    <p className="min-w-0 text-lg font-extrabold break-words text-navy-900">{band.name}</p>
                    <Button variant="ghost" size="sm" className="shrink-0" onClick={() => setEditing(true)}><Pencil className="size-4" /> Editar</Button>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </Card>
        </FadeIn>
      </div>

      <Modal
        open={confirmRegen}
        onClose={() => setConfirmRegen(false)}
        title="Gerar novo link de convite"
        footer={<><Button variant="secondary" onClick={() => setConfirmRegen(false)}>Cancelar</Button><Button onClick={regenerate} loading={busy}>Gerar novo link</Button></>}
      >
        <p className="text-sm text-slate-700">O link atual deixará de funcionar. Quem já se cadastrou continua com acesso normalmente.</p>
      </Modal>
    </>
  )
}
