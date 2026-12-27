import { Timer } from 'lucide-react'
import { isPaidDirectly, type PaymentOptions } from '../../../shared/booking/paymentMethods'
import type { BookingSummary } from '../../../shared/booking/types'
import { formatDeadline } from '../../../shared/format/dates'
import { formatMoney } from '../../../shared/format/money'
import { useToday } from '../../../shared/hooks/useToday'
import { CompanyChat } from './CompanyChat'
import { DirectPayment } from './DirectPayment'
import { OnlinePayment } from './OnlinePayment'

export interface PaymentPromptProps {
  readonly booking: BookingSummary
  /** How it can be paid; null once it does not wait for its payment. */
  readonly options: PaymentOptions | null | undefined
}

/** Shown while a booking waits for its payment: how much, until when, and how to pay it. */
export function PaymentPrompt({ booking, options }: PaymentPromptProps) {
  const today = useToday()
  if (booking.status !== 'PENDING_PAYMENT' || !options) {
    return null
  }
  const isDirect = isPaidDirectly(options)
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
            Te guardamos el lugar hasta las {formatDeadline(booking.paymentDueAt, today)}. Si no
            pagás a tiempo, la reserva se cancela sola.
          </span>
        </p>
      )}
      {isDirect && <DirectPayment bookingCode={booking.code} options={options} />}
      {options.online && <OnlinePayment booking={booking} isAlternative={isDirect} />}
      {!isDirect && !options.online && (
        <>
          <p className="text-sm text-ink">
            Por ahora no se puede pagar online. Comunicate con la empresa para pagar de otra forma.
          </p>
          <CompanyChat bookingCode={booking.code} isTransfer={false} />
        </>
      )}
    </section>
  )
}
