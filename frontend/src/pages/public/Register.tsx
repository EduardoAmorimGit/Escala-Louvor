import { CheckCircle2, LinkIcon } from 'lucide-react'
import { useEffect, useState, type FormEvent } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { api, ApiError, errorMessage } from '../../api/client'
import type { Instrument } from '../../api/types'
import { useAuth } from '../../auth/AuthContext'
import { SkillsPicker } from '../../components/shared'
import { Button, Field, Input, Spinner } from '../../components/ui'
import { AuthShell } from './AuthShell'

type InviteState = { status: 'loading' } | { status: 'valid'; bandName: string } | { status: 'invalid'; message: string }

/** Cadastro de músico pelo link de convite (/convite/:code). */
export default function Register() {
  const { code } = useParams()
  const { register } = useAuth()
  const navigate = useNavigate()
  const [invite, setInvite] = useState<InviteState>({ status: 'loading' })
  const [instruments, setInstruments] = useState<Instrument[]>([])
  const [form, setForm] = useState({ fullName: '', email: '', password: '', confirm: '' })
  const [selected, setSelected] = useState<number[]>([])
  const [singsVocal, setSingsVocal] = useState(false)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    if (!code) {
      setInvite({ status: 'invalid', message: 'O cadastro de músicos é feito pelo link de convite da banda.' })
      return
    }
    api
      .get<{ bandName: string }>(`/api/public/invites/${encodeURIComponent(code)}`)
      .then((r) => setInvite({ status: 'valid', bandName: r.bandName }))
      .catch((e) => setInvite({ status: 'invalid', message: errorMessage(e) }))
    api.get<Instrument[]>('/api/public/instruments').then(setInstruments).catch(() => setInstruments([]))
  }, [code])

  const validate = () => {
    const e: Record<string, string> = {}
    if (!form.fullName.trim()) e.fullName = 'Informe o nome completo.'
    if (!/^\S+@\S+\.\S+$/.test(form.email.trim())) e.email = 'Informe um e-mail válido.'
    if (form.password.length < 6) e.password = 'A senha deve ter pelo menos 6 caracteres.'
    if (form.password !== form.confirm) e.confirm = 'As senhas não conferem.'
    setErrors(e)
    return Object.keys(e).length === 0
  }

  const submit = async (ev: FormEvent) => {
    ev.preventDefault()
    setError(null)
    if (!validate()) return
    setLoading(true)
    try {
      await register({ fullName: form.fullName.trim(), email: form.email.trim(), password: form.password, instrumentIds: selected, singsVocal, inviteCode: code! })
      navigate('/app', { replace: true })
    } catch (err) {
      if (err instanceof ApiError) setErrors(err.fieldErrors)
      setError(errorMessage(err))
    } finally {
      setLoading(false)
    }
  }

  if (invite.status === 'loading') {
    return <AuthShell title="Convite" subtitle="Verificando o link..."><Spinner rows={1} /></AuthShell>
  }

  if (invite.status === 'invalid') {
    return (
      <AuthShell title="Cadastro por convite" subtitle={invite.message}>
        <div className="flex gap-3 rounded-2xl bg-navy-50 p-4 text-sm text-navy-800 ring-1 ring-navy-100">
          <LinkIcon className="mt-0.5 size-4 shrink-0" />
          <p>Peça ao administrador da banda o link de convite atualizado e abra-o neste navegador.</p>
        </div>
        <Link to="/login" className="mt-6 block">
          <Button variant="secondary" className="w-full">Já tenho acesso, quero entrar</Button>
        </Link>
      </AuthShell>
    )
  }

  const set = (key: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement>) => setForm({ ...form, [key]: e.target.value })

  return (
    <AuthShell
      bandName={invite.bandName}
      title="Criar meu acesso"
      subtitle={
        <span className="inline-flex items-center gap-1.5">
          <CheckCircle2 className="size-4 text-emerald-600" /> Convite para <strong className="text-navy-900">{invite.bandName}</strong>
        </span>
      }
    >
      <form onSubmit={submit} className="space-y-4" noValidate>
        <Field label="Nome completo" htmlFor="fullName" error={errors.fullName}>
          <Input id="fullName" value={form.fullName} onChange={set('fullName')} invalid={!!errors.fullName} autoComplete="name" />
        </Field>
        <Field label="E-mail" htmlFor="email" error={errors.email}>
          <Input id="email" type="email" value={form.email} onChange={set('email')} invalid={!!errors.email} autoComplete="email" />
        </Field>
        <div className="stagger grid gap-4 sm:grid-cols-2">
          <Field label="Senha" htmlFor="password" error={errors.password}>
            <Input id="password" type="password" value={form.password} onChange={set('password')} invalid={!!errors.password} autoComplete="new-password" />
          </Field>
          <Field label="Confirmar senha" htmlFor="confirm" error={errors.confirm}>
            <Input id="confirm" type="password" value={form.confirm} onChange={set('confirm')} invalid={!!errors.confirm} autoComplete="new-password" />
          </Field>
        </div>
        <div className="rounded-2xl bg-white p-4 shadow-(--shadow-card)">
          <SkillsPicker instruments={instruments} selected={selected} onChange={setSelected} singsVocal={singsVocal} onVocalChange={setSingsVocal} />
        </div>
        {error && <p className="rounded-xl bg-red-50 px-3 py-2 text-sm text-red-700" role="alert">{error}</p>}
        <Button type="submit" size="lg" loading={loading} className="w-full">
          Entrar na banda
        </Button>
      </form>
      <p className="mt-6 text-center text-sm text-slate-500">
        Já tem acesso?{' '}
        <Link to="/login" className="font-semibold text-navy-700 underline-offset-2 hover:underline">
          Entrar
        </Link>
      </p>
    </AuthShell>
  )
}
