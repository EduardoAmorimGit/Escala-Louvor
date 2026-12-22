import { useEffect } from 'react'
import { useSearchParams } from 'react-router-dom'
import { nextMonth } from './format'
import { hasInvalidYearMonth, parseYearMonth } from './monthParam'

/** Mês selecionado guardado na URL (?ano=&mes=), padrão: próximo mês. */
export function useMonthParam() {
  const [params, setParams] = useSearchParams()
  const { year, month } = parseYearMonth(params.get('ano'), params.get('mes')) ?? nextMonth()
  // Ano ou mês inválido na URL (ex.: mes=13): mostra o mês padrão e corrige a URL.
  const invalid = hasInvalidYearMonth(params)
  useEffect(() => {
    if (!invalid) return
    const next = new URLSearchParams(params)
    next.set('ano', String(year))
    next.set('mes', String(month))
    setParams(next, { replace: true })
  }, [invalid, params, setParams, year, month])
  const setMonth = (v: { year: number; month: number }) => {
    const next = new URLSearchParams(params)
    next.set('ano', String(v.year))
    next.set('mes', String(v.month))
    next.delete('culto')
    setParams(next)
  }
  const serviceId = Number(params.get('culto')) || null
  const setServiceId = (id: number | null) => {
    const next = new URLSearchParams(params)
    next.set('ano', String(year))
    next.set('mes', String(month))
    if (id) next.set('culto', String(id))
    else next.delete('culto')
    setParams(next)
  }
  return { year, month, setMonth, serviceId, setServiceId }
}
