/** Resumo do repertório em edição (o que está na tela, salvo ou não). */
export interface RepertoireSummary {
  count: number
  /** Títulos das músicas sem cantor definido. */
  withoutVocal: string[]
}

export interface ScalePending {
  emptyFunctions: string[]
  emptyRepertoire: boolean
  withoutVocal: string[]
}

/**
 * Pendências de uma escala antes de publicar: funções sem ninguém, repertório vazio e músicas sem
 * vocal. Repertório ainda não carregado (null) não gera pendência.
 */
export function scalePending(
  functions: { id: number; name: string; active: boolean }[],
  slots: { instrumentId: number }[],
  repertoire: RepertoireSummary | null,
): ScalePending | null {
  const used = new Set(slots.map((s) => s.instrumentId))
  const emptyFunctions = functions.filter((f) => f.active && !used.has(f.id)).map((f) => f.name)
  const emptyRepertoire = repertoire !== null && repertoire.count === 0
  const withoutVocal = repertoire?.withoutVocal ?? []
  return emptyFunctions.length || emptyRepertoire || withoutVocal.length ? { emptyFunctions, emptyRepertoire, withoutVocal } : null
}
