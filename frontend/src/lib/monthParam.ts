export interface YearMonth {
  year: number
  month: number
}

const INTEGER = /^\d{1,4}$/

/**
 * Ano e mês lidos da URL (?ano=&mes=). Só aceita números inteiros: ano de 2000 a 2100 e mês de 1
 * a 12. Qualquer outro valor (mes=13, mes=0, mes=abc, vazio) devolve null.
 */
export function parseYearMonth(year: string | null, month: string | null): YearMonth | null {
  if (!year || !month || !INTEGER.test(year.trim()) || !INTEGER.test(month.trim())) return null
  const y = Number(year)
  const m = Number(month)
  return y >= 2000 && y <= 2100 && m >= 1 && m <= 12 ? { year: y, month: m } : null
}

/** A URL traz ano ou mês, mas o par não é válido: deve ser corrigida. */
export function hasInvalidYearMonth(params: URLSearchParams) {
  return (params.has('ano') || params.has('mes')) && !parseYearMonth(params.get('ano'), params.get('mes'))
}
