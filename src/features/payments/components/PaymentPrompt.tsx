import { zodResolver } from '@hookform/resolvers/zod'
import { CreditCard, Timer } from 'lucide-react'
import { useForm } from 'react-hook-form'
import type { BookingAccess, BookingSummary } from '../../../shared/booking/types'
import { formatDeadline } from '../../../shared/format/dates'
import { formatMoney } from '../../../shared/format/money'
import { applyFieldErrors } from '../../../shared/forms/applyFieldErrors'
import { useToday } from '../../../shared/hooks/useToday'
import { Alert, Button, TextField } from '../../../shared/ui'
import { useStartCheckout } from '../hooks/usePayments'
import { payerSchema, type PayerFormValues } from '../schemas'

export interface PaymentPromptProps {
  readonly booking: BookingSummary
  readonly access: BookingAccess
}

/** Shown while a booking waits for its payment: how much, until when, and the button to pay. */
export function PaymentPrompt({ booking, access }: PaymentPromptProps) {
  const checkout = useStartCheckout(access)
  const needsEmail = booking.customer.email === null
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm<PayerFormValues>({
    resolver: needsEmail ? zodResolver(payerSchema) : undefined,
    defaultValues: { email: '' },
  })
  const onSubmit = handleSubmit(({ email }) =>
    checkout.mutate(needsEmail ? email.trim() : undefined, {
      onError: (error) => applyFieldErrors(error, ['email'], setError),
    }),
  )
  const today = useToday()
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
            Te guardamos el lugar hasta las {formatDeadline(booking.paymentDueAt, today)}. Si no
            pagás a tiempo, la reserva se cancela sola.
          </span>
        </p>
      )}
      {checkout.isError && !errors.email && <Alert tone="error">{checkout.error.message}</Alert>}
      <form className="flex flex-col gap-3" onSubmit={onSubmit} noValidate>
        {needsEmail && (
          <TextField
            label="Email para el comprobante"
            type="email"
            autoComplete="email"
            hint="Mercado Pago te lo manda cuando se aprueba el pago."
            error={errors.email?.message}
            {...register('email')}
          />
        )}
        <Button type="submit" size="lg" fullWidth icon={CreditCard} isLoading={checkout.isPending}>
          Pagar con Mercado Pago
        </Button>
      </form>
    </section>
  )
}
