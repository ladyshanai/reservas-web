import type { ReactNode } from 'react'
import { PAYMENT_METHOD_LABELS, type PaymentMethod } from '../../../shared/booking/paymentMethods'
import { formatMoney } from '../../../shared/format/money'
import { Card } from '../../../shared/ui'
import { PaymentMethodField, type PaymentMethodFieldProps } from './PaymentMethodField'

export interface PaymentReviewProps {
  readonly methods: readonly PaymentMethod[]
  /** What register() gives for the way to pay, and its error. */
  readonly field: Omit<PaymentMethodFieldProps, 'methods'>
  readonly amount: number
  readonly currency: string
  /** What the company keeps for the customer meanwhile, e.g. "los lugares". */
  readonly held: string
  /** Cancellation terms. */
  readonly children: ReactNode
}

/** How much and how, in the last step of a booking that is paid. */
export function PaymentReview({
  methods,
  field,
  amount,
  currency,
  held,
  children,
}: PaymentReviewProps) {
  return (
    <Card className="flex flex-col gap-4">
      <PaymentMethodField methods={methods} {...field} />
      {methods.length === 1 && (
        <p className="flex justify-between gap-4 text-ink-muted">
          Pagás con{' '}
          <span className="font-medium text-ink">{PAYMENT_METHOD_LABELS[methods[0]]}</span>
        </p>
      )}
      <p className="flex flex-wrap items-baseline justify-between gap-x-4 text-ink-muted">
        Total{' '}
        <strong className="text-2xl font-semibold text-ink">{formatMoney(amount, currency)}</strong>
      </p>
      <p className="text-sm text-ink-muted">
        Al reservar te guardamos {held}. En la pantalla siguiente ves hasta cuándo podés pagar.
      </p>
      {children}
    </Card>
  )
}
