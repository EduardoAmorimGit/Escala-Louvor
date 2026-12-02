import { CheckCircle2, KeyRound, LinkIcon } from 'lucide-react'
import { useEffect, useState, type FormEvent } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { api, errorMessage } from '../../api/client'
import { Button, Field, Input, Spinner } from '../../components/ui'
import { AuthShell } from './AuthShell'

type State = { status: 'loading' } | { status: 'valid'; firstName: string } | { status: 'invalid'; message: string } | { status: 'done' }

/** Página aberta pelo link de nova senha enviado pelo líder de louvor. */
export default function ResetPassword() {
  // O código fica depois do # do link: o navegador nunca o envia a servidores nem a logs.
  const token = decodeURIComponent(useLocation().hash.slice(1))
  const [state, setState] = useState<State>({ status: 'loading' })
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [error, setError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    api
      .post<{ firstName: string }>('/api/public/password-reset/preview', { token })
      .then((r) => setState({ status: 'valid', firstName: r.firstName }))
      .catch((e) => setState({ status: 'invalid', message: errorMessage(e) }))
  }, [token])

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    setError(null)
    const errs: Record<string, string> = {}
    if (password.length < 8) errs.password = 'A senha deve ter pelo menos 8 caracteres.'
    if (password !== confirm) errs.confirm = 'As senhas não conferem.'
    setErrors(errs)
    if (Object.keys(errs).length) return
    setSaving(true)
    try {
      await api.post('/api/public/password-reset', { token, password })
      setState({ status: 'done' })
    } catch (err) {
      setError(errorMessage(err))
    } finally {
      setSaving(false)
    }
  }

  if (state.status === 'loading') return <AuthShell title="Nova senha" subtitle="Verificando o link..."><Spinner rows={1} /></AuthShell>

  if (state.status === 'invalid') {
    return (
      <AuthShell title="Link indisponível" subtitle={state.message}>
        <div className="flex gap-3 rounded-2xl bg-navy-50 p-4 text-sm text-navy-800 ring-1 ring-navy-100">
          <LinkIcon className="mt-0.5 size-4 shrink-0" />
          <p>Cada link vale por 24 horas e funciona uma única vez. Peça um novo ao líder de louvor.</p>
        </div>
        <Link to="/login" className="mt-6 block"><Button variant="secondary" className="w-full">Ir para o login</Button></Link>
      </AuthShell>
    )
  }

  if (state.status === 'done') {
    return (
      <AuthShell title="Senha alterada" subtitle="Pronto! Use a nova senha para entrar.">
        <div className="flex gap-3 rounded-2xl bg-emerald-50 p-4 text-sm text-emerald-800 ring-1 ring-emerald-100">
          <CheckCircle2 className="mt-0.5 size-4 shrink-0" />
          <p>Sua nova senha foi salva. Este link não funciona mais.</p>
        </div>
        <Link to="/login" className="mt-6 block"><Button size="lg" className="w-full">Entrar</Button></Link>
      </AuthShell>
    )
  }

  return (
    <AuthShell title={`Olá, ${state.firstName}!`} subtitle="Crie uma nova senha para acessar a escala.">
      <form onSubmit={submit} className="space-y-4" noValidate>
        <Field label="Nova senha" htmlFor="password" error={errors.password}>
          <Input id="password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} invalid={!!errors.password} autoComplete="new-password" autoFocus />
        </Field>
        <Field label="Confirmar nova senha" htmlFor="confirm" error={errors.confirm}>
          <Input id="confirm" type="password" value={confirm} onChange={(e) => setConfirm(e.target.value)} invalid={!!errors.confirm} autoComplete="new-password" />
        </Field>
        {error && <p className="rounded-xl bg-red-50 px-3 py-2 text-sm text-red-700" role="alert">{error}</p>}
        <Button type="submit" size="lg" loading={saving} className="w-full">
          <KeyRound className="size-4" /> Salvar nova senha
        </Button>
      </form>
    </AuthShell>
  )
}
