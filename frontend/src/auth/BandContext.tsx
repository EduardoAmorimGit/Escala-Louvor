import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react'
import { api } from '../api/client'

interface BandState {
  /** Nome da banda da igreja; null enquanto o administrador não a criar. */
  name: string | null
  loaded: boolean
  reload: () => Promise<void>
}

const BandContext = createContext<BandState | null>(null)

export function BandProvider({ children }: { children: ReactNode }) {
  const [name, setName] = useState<string | null>(null)
  const [loaded, setLoaded] = useState(false)

  const reload = useCallback(async () => {
    try {
      setName((await api.get<{ name: string | null }>('/api/public/band')).name)
    } catch {
      setName(null)
    } finally {
      setLoaded(true)
    }
  }, [])

  useEffect(() => {
    reload()
  }, [reload])

  useEffect(() => {
    document.title = name ? `${name} · Escala de Louvor` : 'Escala de Louvor'
  }, [name])

  return <BandContext.Provider value={{ name, loaded, reload }}>{children}</BandContext.Provider>
}

export function useBand() {
  const ctx = useContext(BandContext)
  if (!ctx) throw new Error('useBand fora do BandProvider')
  return ctx
}
