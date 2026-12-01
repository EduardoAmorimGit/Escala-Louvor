import { Check, X } from 'lucide-react'
import { useState } from 'react'
import { toast } from 'sonner'
import { api, errorMessage } from '../api/client'
import type { ServiceDetail } from '../api/types'
import { Button } from './ui'

/**
 * Pedido de confirmação para quem foi escalado sem ter marcado disponibilidade.
 * onAnswered recebe o culto atualizado (confirmou) ou null (recusou).
 */
export function ParticipationButtons({ serviceId, onAnswered }: { serviceId: number; onAnswered: (detail: ServiceDetail | null) => void }) {
  const [busy, setBusy] = useState<'yes' | 'no' | null>(null)
  const answer = async (participate: boolean) => {
    setBusy(participate ? 'yes' : 'no')
    try {
      const detail = await api.post<ServiceDetail | undefined>(`/api/me/services/${serviceId}/participation`, { participate })
      toast.success(participate ? 'Participação confirmada. Você está na escala!' : 'Tudo bem. Você saiu da escala deste culto.')
      onAnswered(participate ? detail ?? null : null)
    } catch (err) {
      toast.error(errorMessage(err))
    } finally {
      setBusy(null)
    }
  }
  return (
    <div className="flex flex-wrap gap-2">
      <Button size="sm" onClick={() => answer(true)} loading={busy === 'yes'} disabled={busy !== null}>
        <Check className="size-4" /> Confirmar participação
      </Button>
      <Button size="sm" variant="secondary" onClick={() => answer(false)} loading={busy === 'no'} disabled={busy !== null}>
        <X className="size-4" /> Não poderei
      </Button>
    </div>
  )
}
