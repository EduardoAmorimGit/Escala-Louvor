import { useState, type FormEvent } from 'react'
import { toast } from 'sonner'
import { errorMessage } from '../api/client'
import { useAuth } from '../auth/AuthContext'
import { Button, Field, Input } from './ui'

/** Troca da própria senha (líder ou músico). Quem troca continua conectado. */
export function ChangePasswordForm({ onDone }: { onDone?: () => void }) {
  const { changePassword } = useAuth()
  const [pwd, setPwd] = useState({ currentPassword: '', newPassword: '', confirm: '' })
  const [saving, setSaving] = useState(false)

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    if (pwd.newPassword.length < 8) return toast.error('A nova senha deve ter pelo menos 8 caracteres.')
    if (pwd.newPassword !== pwd.confirm) return toast.error('As senhas não conferem.')
    setSaving(true)
    try {
      await changePassword(pwd.currentPassword, pwd.newPassword)
      setPwd({ currentPassword: '', newPassword: '', confirm: '' })
      toast.success('Senha alterada.')
      onDone?.()
    } catch (err) {
      toast.error(errorMessage(err))
    } finally {
      setSaving(false)
    }
  }

  return (
    <form onSubmit={submit} className="space-y-4">
      <Field label="Senha atual" htmlFor="cur">
        <Input id="cur" type="password" value={pwd.currentPassword} onChange={(e) => setPwd({ ...pwd, currentPassword: e.target.value })} autoComplete="current-password" />
      </Field>
      <Field label="Nova senha" htmlFor="new" hint="Pelo menos 8 caracteres.">
        <Input id="new" type="password" value={pwd.newPassword} onChange={(e) => setPwd({ ...pwd, newPassword: e.target.value })} autoComplete="new-password" />
      </Field>
      <Field label="Confirmar nova senha" htmlFor="conf">
        <Input id="conf" type="password" value={pwd.confirm} onChange={(e) => setPwd({ ...pwd, confirm: e.target.value })} autoComplete="new-password" />
      </Field>
      <Button type="submit" variant="secondary" loading={saving} className="w-full" disabled={!pwd.currentPassword}>Alterar senha</Button>
    </form>
  )
}
