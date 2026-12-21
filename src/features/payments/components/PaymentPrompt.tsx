import { CreditCard, Timer } from 'lucide-react'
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
    <section
      aria-label="Pago"
      className="flex flex-col gap-3 rounded-xl border border-warning-line bg-warning-soft p-4"
    >
      <p className="text-lg font-semibold text-ink">
        Falta pagar{booking.appliedPrice !== null && ` ${formatMoney(booking.appliedPrice)}`}.
      </p>
      {booking.paymentDueAt && (
        <p className="flex items-start gap-2 text-sm text-warning-ink">
          <Timer aria-hidden className="mt-0.5 size-4 shrink-0" />
          <span>
            Te guardamos el lugar hasta las {formatClockTime(booking.paymentDueAt)}. Si no pagás a
            tiempo, la reserva se cancela sola.
          </span>
        </p>
      )}
      {checkout.isError && <Alert tone="error">{checkout.error.message}</Alert>}
      <Button
        size="lg"
        fullWidth
        icon={CreditCard}
        isLoading={checkout.isPending}
        onClick={() => checkout.mutate()}
      >
        Pagar con Mercado Pago
      </Button>
    </section>
  )
}
