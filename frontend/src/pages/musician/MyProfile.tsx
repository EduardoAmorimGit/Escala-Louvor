import { useEffect, useState, type FormEvent } from 'react'
import { toast } from 'sonner'
import { api, ApiError, errorMessage } from '../../api/client'
import type { Instrument, Musician } from '../../api/types'
import { useAuth } from '../../auth/AuthContext'
import { ChangePasswordForm } from '../../components/ChangePasswordForm'
import { SkillsPicker } from '../../components/shared'
import { Button, Card, CardHeader, ErrorState, Field, Input, PageHeader, Spinner } from '../../components/ui'
import { useApi } from '../../lib/useApi'

export default function MyProfile() {
  const { refresh } = useAuth()
  const profile = useApi<Musician>('/api/me/profile')
  const instruments = useApi<Instrument[]>('/api/public/instruments')
  const [form, setForm] = useState({ fullName: '', email: '', phone: '' })
  const [selected, setSelected] = useState<number[]>([])
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [saving, setSaving] = useState(false)
  const [currentPassword, setCurrentPassword] = useState('')

  useEffect(() => {
    const p = profile.data
    if (!p) return
    setForm({ fullName: p.fullName, email: p.email, phone: p.phone ?? '' })
    setSelected(p.instruments.map((i) => i.id))
  }, [profile.data])

  if (profile.loading && !profile.data) return <Spinner />
  if (profile.error) return <ErrorState message={profile.error} onRetry={profile.reload} />

  // O e-mail é o login: trocá-lo pede a senha atual.
  const emailChanged = form.email.trim().toLowerCase() !== (profile.data?.email ?? '').toLowerCase()

  const save = async (e: FormEvent) => {
    e.preventDefault()
    const errs: Record<string, string> = {}
    if (!form.fullName.trim()) errs.fullName = 'Informe o nome completo.'
    if (!/^\S+@\S+\.\S+$/.test(form.email.trim())) errs.email = 'Informe um e-mail válido.'
    if (emailChanged && !currentPassword) errs.currentPassword = 'Confirme sua senha atual para trocar o e-mail.'
    setErrors(errs)
    if (Object.keys(errs).length) return
    setSaving(true)
    try {
      const updated = await api.put<Musician>('/api/me/profile', {
        ...form,
        instrumentIds: selected,
        currentPassword: emailChanged ? currentPassword : undefined,
      })
      profile.setData(updated)
      setCurrentPassword('')
      await refresh()
      toast.success('Cadastro atualizado.')
    } catch (err) {
      if (err instanceof ApiError) setErrors(err.fieldErrors)
      toast.error(errorMessage(err))
    } finally {
      setSaving(false)
    }
  }

  return (
    <>
      <PageHeader title="Meu cadastro" description="Mantenha seus dados e habilidades musicais atualizados." />
      <div className="grid gap-6 lg:grid-cols-[1.5fr_1fr]">
        <Card>
          <CardHeader title="Dados pessoais e habilidades" />
          <form onSubmit={save} className="space-y-5 p-5" noValidate>
            <Field label="Nome completo" htmlFor="fullName" error={errors.fullName}>
              <Input id="fullName" value={form.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })} invalid={!!errors.fullName} />
            </Field>
            <div className="stagger grid gap-4 sm:grid-cols-2">
              <Field label="E-mail" htmlFor="email" error={errors.email}>
                <Input id="email" type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} invalid={!!errors.email} />
              </Field>
              <Field label="Telefone (opcional)" htmlFor="phone" error={errors.phone}>
                <Input id="phone" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} placeholder="(21) 99999-0000" />
              </Field>
            </div>
            {emailChanged && (
              <Field label="Senha atual" htmlFor="emailPwd" hint="Para trocar o e-mail, confirme sua senha." error={errors.currentPassword}>
                <Input id="emailPwd" type="password" value={currentPassword} onChange={(e) => setCurrentPassword(e.target.value)} autoComplete="current-password" invalid={!!errors.currentPassword} />
              </Field>
            )}
            <div className="border-t border-slate-100 pt-5">
              <SkillsPicker
                instruments={[
                  ...(instruments.data ?? []),
                  // Instrumento desativado pelo admin que o músico ainda possui: continua visível para poder removê-lo.
                  ...(profile.data?.instruments ?? []).filter((held) => !(instruments.data ?? []).some((i) => i.id === held.id)),
                ]}
                selected={selected}
                onChange={setSelected}
              />
            </div>
            <div className="flex justify-end">
              <Button type="submit" loading={saving}>Salvar alterações</Button>
            </div>
          </form>
        </Card>
        <Card className="self-start">
          <CardHeader title="Alterar senha" />
          <div className="p-5">
            <ChangePasswordForm />
          </div>
        </Card>
      </div>
    </>
  )
}
