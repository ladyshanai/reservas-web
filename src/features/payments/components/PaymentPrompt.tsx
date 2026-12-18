import type { BookingAccess, BookingSummary } from '../../../shared/booking/types'
import { formatClockTime } from '../../../shared/format/dates'
import { formatMoney } from '../../../shared/format/money'
import { Alert, Button } from '../../../shared/ui'
import { useStartCheckout } from '../hooks/usePayments'

export interface PaymentPromptProps {
  readonly booking: BookingSummary
  readonly access: BookingAccess
}

/** Shown while a booking waits for its payment: how much, until when, and the button to pay. */
export function PaymentPrompt({ booking, access }: PaymentPromptProps) {
  const checkout = useStartCheckout(access)
  if (booking.status !== 'PENDING_PAYMENT') {
    return null
  }
  return (
    <section aria-label="Pago" className="flex flex-col gap-2 rounded-lg bg-brand-accent/30 p-3">
      <p className="font-semibold">
        Falta pagar{booking.appliedPrice !== null && ` ${formatMoney(booking.appliedPrice)}`}.
      </p>
      {booking.paymentDueAt && (
        <p className="text-sm">
          Te guardamos el lugar hasta las {formatClockTime(booking.paymentDueAt)}. Si no pagás a
          tiempo, la reserva se cancela sola.
        </p>
      )}
      {checkout.isError && <Alert tone="error">{checkout.error.message}</Alert>}
      <Button isLoading={checkout.isPending} onClick={() => checkout.mutate()}>
        Pagar con Mercado Pago
      </Button>
    </section>
  )
}
