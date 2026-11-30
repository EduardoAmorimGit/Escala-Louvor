import { useCallback, useEffect, useRef, useState } from 'react'
import { api, errorMessage } from '../api/client'

/**
 * Carrega um recurso GET e expõe recarregamento. path nulo = não carrega.
 * Ao trocar de path, os dados anteriores são descartados e respostas atrasadas de requisições
 * antigas são ignoradas (evita mostrar o culto ou mês errado ao clicar rápido).
 */
export function useApi<T>(path: string | null) {
  const [data, setData] = useState<T | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(path !== null)
  const latest = useRef(0)

  const reload = useCallback(async () => {
    if (path === null) return
    const id = ++latest.current
    setLoading(true)
    setError(null)
    try {
      const result = await api.get<T>(path)
      if (id === latest.current) setData(result)
    } catch (e) {
      if (id === latest.current) setError(errorMessage(e))
    } finally {
      if (id === latest.current) setLoading(false)
    }
  }, [path])

  useEffect(() => {
    setData(null)
    reload()
  }, [reload])

  return { data, setData, error, loading, reload }
}
