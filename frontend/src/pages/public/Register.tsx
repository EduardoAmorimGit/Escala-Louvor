import { useEffect, useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { api, ApiError, errorMessage } from '../../api/client'
import type { Instrument } from '../../api/types'
import { useAuth } from '../../auth/AuthContext'
import { SkillsPicker } from '../../components/shared'
import { Button, Field, Input } from '../../components/ui'
import { AuthShell } from './AuthShell'

export default function Register() {
  const { register } = useAuth()
  const navigate = useNavigate()
  const [instruments, setInstruments] = useState<Instrument[]>([])
  const [form, setForm] = useState({ fullName: '', email: '', password: '', confirm: '' })
  const [selected, setSelected] = useState<number[]>([])
  const [singsVocal, setSingsVocal] = useState(false)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    api.get<Instrument[]>('/api/public/instruments').then(setInstruments).catch(() => setInstruments([]))
  }, [])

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
      await register({ fullName: form.fullName.trim(), email: form.email.trim(), password: form.password, instrumentIds: selected, singsVocal })
      navigate('/app', { replace: true })
    } catch (err) {
      if (err instanceof ApiError) setErrors(err.fieldErrors)
      setError(errorMessage(err))
    } finally {
      setLoading(false)
    }
  }

  const set = (key: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement>) => setForm({ ...form, [key]: e.target.value })

  return (
    <AuthShell title="Criar conta" subtitle="Cadastre-se como músico do ministério de louvor.">
      <form onSubmit={submit} className="space-y-4" noValidate>
        <Field label="Nome completo" htmlFor="fullName" error={errors.fullName}>
          <Input id="fullName" value={form.fullName} onChange={set('fullName')} invalid={!!errors.fullName} autoComplete="name" />
        </Field>
        <Field label="E-mail" htmlFor="email" error={errors.email}>
          <Input id="email" type="email" value={form.email} onChange={set('email')} invalid={!!errors.email} autoComplete="email" />
        </Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Senha" htmlFor="password" error={errors.password}>
            <Input id="password" type="password" value={form.password} onChange={set('password')} invalid={!!errors.password} autoComplete="new-password" />
          </Field>
          <Field label="Confirmar senha" htmlFor="confirm" error={errors.confirm}>
            <Input id="confirm" type="password" value={form.confirm} onChange={set('confirm')} invalid={!!errors.confirm} autoComplete="new-password" />
          </Field>
        </div>
        <div className="rounded-xl bg-white p-4 ring-1 ring-slate-200">
          <SkillsPicker instruments={instruments} selected={selected} onChange={setSelected} singsVocal={singsVocal} onVocalChange={setSingsVocal} />
        </div>
        {error && <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700" role="alert">{error}</p>}
        <Button type="submit" loading={loading} className="w-full">
          Criar conta
        </Button>
      </form>
      <p className="mt-6 text-center text-sm text-slate-500">
        Já tem conta?{' '}
        <Link to="/login" className="font-medium text-navy-700 underline-offset-2 hover:underline">
          Entrar
        </Link>
      </p>
    </AuthShell>
  )
}
