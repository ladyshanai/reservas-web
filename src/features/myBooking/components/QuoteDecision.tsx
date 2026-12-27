import type { CustomerDecision } from '../../../shared/booking/bookingStatus'
import { formatMoney } from '../../../shared/format/money'
import { Button, ConfirmButton } from '../../../shared/ui'

export interface QuoteDecisionProps {
  readonly price: number
  readonly onDecide: (decision: CustomerDecision) => void
  readonly isPending: boolean
}

/** The price the company set to a request, and what its customer answers. */
export function QuoteDecision({ price, onDecide, isPending }: QuoteDecisionProps) {
  return (
    <section
      aria-label="Precio de la empresa"
      className="flex flex-col gap-3 rounded-xl border border-brand-muted bg-brand-soft p-4"
    >
      <p className="flex flex-col text-ink">
        <span className="text-sm">Precio de la empresa</span>{' '}
        <strong className="text-3xl font-bold">{formatMoney(price)}</strong>
      </p>
      <p className="text-sm text-ink">Si lo aceptás, el envío queda confirmado.</p>
      <div className="flex flex-col gap-2">
        <Button size="lg" fullWidth isLoading={isPending} onClick={() => onDecide('CONFIRMED')}>
          Aceptar precio
        </Button>
        <ConfirmButton
          label="Rechazar"
          question="¿Rechazar el precio? El pedido se cierra y no se puede recuperar."
          confirmLabel="Sí, rechazar"
          isLoading={isPending}
          onConfirm={() => onDecide('REJECTED')}
        />
      </div>
    </section>
  )
}
