import { ArrowRight, CalendarCheck2, Check, CheckCircle2, ClipboardList, Lock } from 'lucide-react'
import { AnimatePresence, motion } from 'motion/react'
import { useEffect, useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { toast } from 'sonner'
import { api, errorMessage } from '../../api/client'
import type { MyMonthAvailability, OpenMonth } from '../../api/types'
import { DateBlock } from '../../components/shared'
import { Badge, Button, Card, EmptyState, ErrorState, PageHeader, Spinner, cx } from '../../components/ui'
import { monthLabel, plural, shortDate, time } from '../../lib/format'
import { hasInvalidYearMonth, parseYearMonth } from '../../lib/monthParam'
import { useApi } from '../../lib/useApi'

export default function MyAvailability() {
  const [params, setParams] = useSearchParams()
  const months = useApi<OpenMonth[]>('/api/me/availability/months')
  // Sem mês na URL, abre o primeiro mês com o período aberto.
  const defaultMonth = months.data?.find((m) => m.open) ?? months.data?.[0]
  const fromUrl = parseYearMonth(params.get('ano'), params.get('mes'))
  const year = fromUrl?.year ?? defaultMonth?.year
  const month = fromUrl?.month ?? defaultMonth?.month
  // Ano ou mês inválido na URL (ex.: mes=13): tira da URL e abre o mês padrão.
  const invalid = hasInvalidYearMonth(params)
  useEffect(() => {
    if (!invalid) return
    const next = new URLSearchParams(params)
    next.delete('ano')
    next.delete('mes')
    setParams(next, { replace: true })
  }, [invalid, params, setParams])
  const path = year && month ? `/api/me/availability/${year}/${month}` : null
  const { data, setData, error, loading, reload } = useApi<MyMonthAvailability>(path)
  const [selected, setSelected] = useState<Set<number>>(new Set())
  const [saving, setSaving] = useState(false)
  const [justSaved, setJustSaved] = useState(false)

  useEffect(() => {
    if (!data) return
    setSelected(new Set(data.services.filter((s) => s.available).map((s) => s.serviceId)))
  }, [data])

  // Trocar de mês limpa a confirmação do salvamento anterior.
  useEffect(() => setJustSaved(false), [path])

  const dirty = useMemo(() => {
    if (!data) return false
    const original = new Set(data.services.filter((s) => s.available).map((s) => s.serviceId))
    return !data.responded || original.size !== selected.size || [...selected].some((id) => !original.has(id))
  }, [data, selected])

  if (months.loading) return <Spinner />
  if (months.error) return <ErrorState message={months.error} onRetry={months.reload} />

  if (!path) {
    return (
      <>
        <PageHeader title="Minha disponibilidade" />
        <Card>
          <EmptyState icon={<CalendarCheck2 className="size-5" />} title="Nenhum período de disponibilidade aberto" description="Quando o líder de louvor abrir o preenchimento do próximo mês, os cultos aparecerão aqui." />
        </Card>
      </>
    )
  }

  const toggle = (id: number) => {
    const next = new Set(selected)
    if (next.has(id)) next.delete(id)
    else next.add(id)
    setSelected(next)
    setJustSaved(false)
  }

  const save = async () => {
    if (!year || !month) return
    setSaving(true)
    try {
      const saved = await api.put<MyMonthAvailability>(`/api/me/availability/${year}/${month}`, { availableServiceIds: [...selected] })
      setData(saved)
      setJustSaved(true)
      toast.success('Disponibilidade registrada com sucesso.')
    } catch (err) {
      toast.error(errorMessage(err))
    } finally {
      setSaving(false)
    }
  }

  const open = data?.open ?? false

  return (
    <>
      <PageHeader
        title="Minha disponibilidade"
        description="Marque os cultos em que você poderá servir. Quando o período fecha, o mês mostra só os cultos em que você foi escalado."
        actions={
          (months.data?.length ?? 0) > 1 && (
            <div className="flex gap-1 rounded-lg bg-white p-1 shadow-sm ring-1 ring-slate-200">
              {months.data!.map((m) => (
                <button
                  key={`${m.year}-${m.month}`}
                  onClick={() => setParams({ ano: String(m.year), mes: String(m.month) })}
                  className={cx('rounded-md px-3 py-1.5 text-sm font-medium', m.year === year && m.month === month ? 'bg-navy-900 text-white' : 'text-slate-600 hover:bg-slate-100')}
                >
                  <span className="flex items-center gap-1.5">
                    {!m.open && <Lock className="size-3" aria-label="fechado" />}
                    {monthLabel(m.year, m.month)}
                  </span>
                </button>
              ))}
            </div>
          )
        }
      />

      {loading && !data ? (
        <Spinner />
      ) : error ? (
        <ErrorState message={error} onRetry={reload} />
      ) : data && !data.open ? (
        <ClosedMonth data={data} />
      ) : data ? (
        <Card className="overflow-hidden">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-5 py-4">
            <div>
              <h2 className="text-xl font-extrabold text-navy-900">Disponibilidade — {monthLabel(data.year, data.month)}</h2>
              <p className="mt-0.5 text-sm text-slate-500">
                {selected.size} de {plural(data.services.length, 'culto selecionado', 'cultos selecionados')}
              </p>
            </div>
            <div className="flex items-center gap-2">
              {!open ? (
                <Badge tone="red"><Lock className="size-3" /> Prazo encerrado</Badge>
              ) : data.responded ? (
                <Badge tone="green">Respondido</Badge>
              ) : (
                <Badge tone="amber">Aguardando sua resposta</Badge>
              )}
            </div>
          </div>

          {open && (
            <div className="flex gap-2 border-b border-slate-100 bg-slate-50/60 px-5 py-2.5">
              <Button size="sm" variant="ghost" onClick={() => { setSelected(new Set(data.services.map((s) => s.serviceId))); setJustSaved(false) }}>Marcar todos</Button>
              <Button size="sm" variant="ghost" onClick={() => { setSelected(new Set()); setJustSaved(false) }}>Limpar</Button>
            </div>
          )}

          {data.services.length === 0 ? (
            <EmptyState title="Nenhum culto ativo neste mês" />
          ) : (
            <ul className="stagger divide-y divide-slate-100">
              {data.services.map((s) => {
                const checked = selected.has(s.serviceId)
                return (
                  <li key={s.serviceId}>
                    <label className={cx('flex cursor-pointer items-center gap-4 px-5 py-3.5 transition-colors', open ? 'hover:bg-slate-50' : 'cursor-default', checked && 'bg-emerald-50/40')}>
                      <input type="checkbox" className="peer sr-only" checked={checked} disabled={!open} onChange={() => toggle(s.serviceId)} />
                      <span className={cx('grid size-6 shrink-0 place-items-center rounded-lg ring-1 ring-inset transition-colors duration-200 peer-focus-visible:outline-2 peer-focus-visible:outline-navy-600', checked ? 'bg-emerald-600 text-white ring-emerald-600' : 'bg-white ring-slate-300')}>
                        <AnimatePresence initial={false}>{checked && <motion.span initial={{ scale: 0, rotate: -20 }} animate={{ scale: 1, rotate: 0 }} exit={{ scale: 0 }} transition={{ type: 'spring', stiffness: 600, damping: 28 }}><Check className="size-4" strokeWidth={3} /></motion.span>}</AnimatePresence>
                      </span>
                      <span className="tabular w-14 shrink-0 font-semibold text-navy-900">{shortDate(s.date)}</span>
                      <span className="tabular w-12 shrink-0 text-sm text-slate-600">{time(s.time)}</span>
                      <span className="min-w-0 flex-1">
                        <span className="block font-medium text-slate-800">{s.dayLabel}</span>
                        <span className="block truncate text-xs text-slate-500">{s.description}</span>
                      </span>
                      <span className="hidden text-sm sm:block">
                        {checked ? <span className="font-medium text-emerald-700">Disponível</span> : data.responded || !open ? <span className="text-slate-400">Indisponível</span> : null}
                      </span>
                    </label>
                  </li>
                )
              })}
            </ul>
          )}

          {open && data.services.length > 0 && (
            <div className="sticky bottom-0 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 bg-white/95 px-5 py-3 backdrop-blur">
              <AnimatePresence mode="wait" initial={false}>
                {justSaved ? (
                  <motion.p key="saved" initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="flex items-center gap-2 text-sm font-semibold text-emerald-700"><CheckCircle2 className="size-4" /> Suas respostas foram registradas.</motion.p>
                ) : dirty ? (
                  <motion.p key="dirty" initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="text-sm font-medium text-amber-700">Você tem alterações não salvas.</motion.p>
                ) : (
                  <motion.p key="idle" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="text-sm text-slate-500">Você pode alterar enquanto o prazo estiver aberto.</motion.p>
                )}
              </AnimatePresence>
              <Button onClick={save} loading={saving} variant="primary">Salvar disponibilidade</Button>
            </div>
          )}
        </Card>
      ) : null}
    </>
  )
}

/** Mês com período fechado: mostra só os cultos em que o músico está escalado. */
function ClosedMonth({ data }: { data: MyMonthAvailability }) {
  return (
    <Card className="overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-5 py-4">
        <div>
          <h2 className="text-xl font-extrabold text-navy-900">Sua escala — {monthLabel(data.year, data.month)}</h2>
          <p className="mt-0.5 text-sm text-slate-500">
            {data.services.length ? `Você foi escalado em ${plural(data.services.length, 'culto', 'cultos')}.` : 'Período de disponibilidade encerrado.'}
          </p>
        </div>
        <Badge tone="slate"><Lock className="size-3" /> Escala fechada</Badge>
      </div>
      {data.services.length === 0 ? (
        <EmptyState
          icon={<ClipboardList className="size-5" />}
          title={data.publishedScales === 0 ? 'A escala deste mês ainda está sendo montada' : 'Você não foi escalado neste mês'}
          description={data.publishedScales === 0 ? 'Assim que o líder publicar, seus cultos aparecem aqui.' : 'Os cultos em que você servir aparecerão aqui.'}
        />
      ) : (
        <ul className="stagger divide-y divide-slate-100">
          {data.services.map((s) => (
            <li key={s.serviceId}>
              <Link to={`/app/cultos/${s.serviceId}`} className="group flex items-center gap-3 px-5 py-3.5 transition-colors hover:bg-slate-50">
                <DateBlock date={s.date} />
                <div className="min-w-0 flex-1">
                  <p className="font-bold text-navy-900">{s.dayLabel} · {time(s.time)}</p>
                  <p className="truncate text-sm text-slate-500">{s.description}</p>
                </div>
                <div className="hidden flex-wrap justify-end gap-1 sm:flex">
                  {s.myFunctions.map((f) => <Badge key={f} tone="gold">{f}</Badge>)}
                </div>
                <ArrowRight className="size-4 text-slate-300 transition-transform group-hover:translate-x-0.5 group-hover:text-navy-600" />
              </Link>
            </li>
          ))}
        </ul>
      )}
    </Card>
  )
}
