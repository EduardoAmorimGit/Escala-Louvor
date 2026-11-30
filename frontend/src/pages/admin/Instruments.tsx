import { Guitar, Pencil, Plus } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { toast } from 'sonner'
import { api, errorMessage } from '../../api/client'
import type { Instrument } from '../../api/types'
import { Badge, Button, Card, EmptyState, ErrorState, Field, Input, Modal, PageHeader, Spinner, Toggle } from '../../components/ui'
import { useApi } from '../../lib/useApi'

export default function Instruments() {
  const { data, error, loading, reload } = useApi<Instrument[]>('/api/admin/instruments')
  const [editing, setEditing] = useState<Instrument | 'new' | null>(null)
  const [name, setName] = useState('')
  const [order, setOrder] = useState('')
  const [saving, setSaving] = useState(false)

  const open = (i: Instrument | 'new') => {
    setEditing(i)
    setName(i === 'new' ? '' : i.name)
    setOrder(i === 'new' ? '' : String(i.displayOrder))
  }

  const save = async (e?: FormEvent) => {
    e?.preventDefault()
    if (!name.trim()) return toast.error('Informe o nome do instrumento.')
    setSaving(true)
    const body = { name: name.trim(), displayOrder: order ? Number(order) : null, active: editing === 'new' ? true : editing!.active }
    try {
      if (editing === 'new') await api.post('/api/admin/instruments', body)
      else await api.put(`/api/admin/instruments/${editing!.id}`, body)
      toast.success('Instrumento salvo.')
      setEditing(null)
      reload()
    } catch (err) {
      toast.error(errorMessage(err))
    } finally {
      setSaving(false)
    }
  }

  const toggle = async (i: Instrument) => {
    try {
      await api.put(`/api/admin/instruments/${i.id}`, { name: i.name, displayOrder: i.displayOrder, active: !i.active })
      toast.success(i.active ? `${i.name} desativado.` : `${i.name} ativado.`)
      reload()
    } catch (err) {
      toast.error(errorMessage(err))
    }
  }

  return (
    <>
      <PageHeader
        title="Instrumentos"
        description="Lista de instrumentos que os músicos podem selecionar. Desativar oculta o instrumento de novos cadastros sem afetar o histórico."
        actions={<Button onClick={() => open('new')}><Plus className="size-4" /> Novo instrumento</Button>}
      />
      <Card className="overflow-hidden">
        {loading && !data ? (
          <Spinner />
        ) : error ? (
          <div className="p-5"><ErrorState message={error} onRetry={reload} /></div>
        ) : !data?.length ? (
          <EmptyState icon={<Guitar className="size-5" />} title="Nenhum instrumento" />
        ) : (
          <ul className="stagger divide-y divide-slate-100">
            {data.map((i) => (
              <li key={i.id} className="flex items-center gap-4 px-5 py-3">
                <span className="tabular grid size-8 place-items-center rounded-md bg-slate-100 text-xs font-semibold text-slate-500">{i.displayOrder}</span>
                <span className={i.active ? 'flex-1 font-medium text-navy-900' : 'flex-1 font-medium text-slate-400'}>{i.name}</span>
                {i.active ? <Badge tone="green">Ativo</Badge> : <Badge tone="slate">Inativo</Badge>}
                <Toggle checked={i.active} onChange={() => toggle(i)} label={i.active ? 'Desativar instrumento' : 'Ativar instrumento'} />
                <Button size="sm" variant="ghost" onClick={() => open(i)}><Pencil className="size-4" /> Editar</Button>
              </li>
            ))}
          </ul>
        )}
      </Card>
      <Modal
        open={editing !== null}
        onClose={() => setEditing(null)}
        title={editing === 'new' ? 'Novo instrumento' : 'Editar instrumento'}
        footer={<><Button variant="secondary" onClick={() => setEditing(null)}>Cancelar</Button><Button onClick={() => save()} loading={saving}>Salvar</Button></>}
      >
        <form onSubmit={save} className="space-y-4">
          <Field label="Nome" htmlFor="i-name">
            <Input id="i-name" value={name} onChange={(e) => setName(e.target.value)} autoFocus />
          </Field>
          <Field label="Ordem de exibição" htmlFor="i-order" hint="Opcional. Menor número aparece primeiro.">
            <Input id="i-order" type="number" min={0} value={order} onChange={(e) => setOrder(e.target.value)} />
          </Field>
          <button type="submit" className="hidden" />
        </form>
      </Modal>
    </>
  )
}
