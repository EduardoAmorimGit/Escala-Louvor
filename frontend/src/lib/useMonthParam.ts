import { useSearchParams } from 'react-router-dom'
import { nextMonth } from './format'

/** Mês selecionado guardado na URL (?ano=&mes=), padrão: próximo mês. */
export function useMonthParam() {
  const [params, setParams] = useSearchParams()
  const fallback = nextMonth()
  const year = Number(params.get('ano')) || fallback.year
  const month = Number(params.get('mes')) || fallback.month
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
