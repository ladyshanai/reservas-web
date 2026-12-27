import type { CustomerDecision } from '../../../shared/booking/bookingStatus'
import { Button } from '../../../shared/ui'

export interface QuoteDecisionProps {
  readonly onDecide: (decision: CustomerDecision) => void
  readonly isPending: boolean
}

/** What the customer answers to the price of a quoted request. */
export function QuoteDecision({ onDecide, isPending }: QuoteDecisionProps) {
  return (
    <div className="flex gap-2">
      <Button isLoading={isPending} onClick={() => onDecide('CONFIRMED')}>
        Aceptar precio
      </Button>
      <Button variant="secondary" disabled={isPending} onClick={() => onDecide('REJECTED')}>
        Rechazar
      </Button>
    </div>
  )
}
