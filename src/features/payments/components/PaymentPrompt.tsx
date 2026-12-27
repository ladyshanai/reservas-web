import type { ReactNode } from 'react'
import { isPaidDirectly, type PaymentOptions } from '../../../shared/booking/paymentMethods'
import type { BookingSummary } from '../../../shared/booking/types'
import { formatMoney } from '../../../shared/format/money'
import { Alert } from '../../../shared/ui'
import { useTimeToPay } from '../hooks/useTimeToPay'
import { CompanyChat } from './CompanyChat'
import { DirectPayment } from './DirectPayment'
import { OnlinePayment } from './OnlinePayment'
import { PaymentDeadline } from './PaymentDeadline'

export interface PaymentPromptProps {
  readonly booking: BookingSummary
  /** How it can be paid; null once it does not wait for its payment. */
  readonly options: PaymentOptions | null | undefined
  /** What is kept meanwhile, e.g. "los lugares". */
  readonly held: string
  /** The customer already went to pay and came back without paying. */
  readonly isRetry?: boolean
  /** What is being paid, above the amount, where the page does not say it. */
  readonly children?: ReactNode
}

/** Shown while a booking waits for its payment: how much, until when, and how to pay it. */
export function PaymentPrompt({ booking, options, held, isRetry, children }: PaymentPromptProps) {
  const time = useTimeToPay(booking)
  if (booking.status !== 'PENDING_PAYMENT' || !options) {
    return null
  }
  if (time === 'OVER') {
    return (
      <Alert tone="warning" title="Se terminó el tiempo para pagar">
        Estamos verificando si llegó algún pago. No pagues ahora: esta pantalla se actualiza sola.
      </Alert>
    )
  }
  const isDirect = isPaidDirectly(options)
  return (
    <section aria-label="Pago" className="flex flex-col gap-4">
      {booking.paymentDueAt && (
        <PaymentDeadline dueAt={booking.paymentDueAt} held={held} isSoon={time === 'SOON'} />
      )}
      <div className="flex flex-col gap-4 rounded-xl border border-line bg-surface p-4 shadow-xs">
        {children}
        {booking.appliedPrice !== null && (
          <p className="flex flex-wrap items-baseline justify-between gap-x-4 text-ink-muted not-first:border-t not-first:border-line not-first:pt-4">
            Falta pagar{' '}
            <strong className="text-2xl font-semibold text-ink">
              {formatMoney(booking.appliedPrice)}
            </strong>
          </p>
        )}
        {isDirect && <DirectPayment bookingCode={booking.code} options={options} />}
        {options.online && (
          <OnlinePayment booking={booking} isAlternative={isDirect} isRetry={isRetry} />
        )}
        {!isDirect && !options.online && (
          <>
            <p className="text-sm text-ink">
              Por ahora no se puede pagar online. Comunicate con la empresa para pagar de otra
              forma.
            </p>
            <CompanyChat bookingCode={booking.code} about="PAY" />
          </>
        )}
      </div>
    </section>
  )
}
