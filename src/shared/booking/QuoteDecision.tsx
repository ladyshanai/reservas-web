import { Alert, Button, ConfirmButton } from '../ui'
import { isCancellable, type BookingStatus, type CustomerDecision } from './bookingStatus'

export interface QuoteDecisionProps {
  readonly status: BookingStatus
  readonly onDecide: (decision: CustomerDecision) => void
  readonly isPending: boolean
  readonly error: Error | null
  /** e.g. "Cancelar envío" */
  readonly cancelLabel: string
  readonly cancelQuestion: string
}

/** Customer actions on a quoted request: accept or reject the price, and cancel. */
export function QuoteDecision({
  status,
  onDecide,
  isPending,
  error,
  cancelLabel,
  cancelQuestion,
}: QuoteDecisionProps) {
  return (
    <>
      {error && <Alert tone="error">{error.message}</Alert>}
      {status === 'QUOTED' && (
        <div className="flex gap-2">
          <Button isLoading={isPending} onClick={() => onDecide('CONFIRMED')}>
            Aceptar precio
          </Button>
          <Button variant="secondary" disabled={isPending} onClick={() => onDecide('REJECTED')}>
            Rechazar
          </Button>
        </div>
      )}
      {isCancellable(status) && (
        <ConfirmButton
          label={cancelLabel}
          question={cancelQuestion}
          confirmLabel="Sí, cancelar"
          isLoading={isPending}
          onConfirm={() => onDecide('CANCELLED')}
        />
      )}
    </>
  )
}
