import { zodResolver } from '@hookform/resolvers/zod'
import { CreditCard, ShieldCheck } from 'lucide-react'
import { useForm } from 'react-hook-form'
import type { BookingSummary } from '../../../shared/booking/types'
import { applyFieldErrors } from '../../../shared/forms/applyFieldErrors'
import { Alert, Button, TextField } from '../../../shared/ui'
import { useStartCheckout } from '../hooks/usePayments'
import { payerSchema, type PayerFormValues } from '../schemas'

export interface OnlinePaymentProps {
  readonly booking: BookingSummary
  /** The customer chose another method: this one is only an alternative. */
  readonly isAlternative: boolean
  readonly isRetry?: boolean
}

/** Button to pay at the provider, asking for the email if the booking has none. */
export function OnlinePayment({ booking, isAlternative, isRetry = false }: OnlinePaymentProps) {
  const checkout = useStartCheckout(booking.code)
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
  return (
    <>
      {isAlternative && (
        <p className="border-t border-line pt-3 text-sm text-ink">
          También podés pagar ahora, y la reserva se confirma en el momento.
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
        <Button
          type="submit"
          size="lg"
          fullWidth
          variant={isAlternative ? 'secondary' : 'primary'}
          icon={CreditCard}
          isLoading={checkout.isPending}
        >
          {isRetry ? 'Intentar de nuevo' : 'Pagar con Mercado Pago'}
        </Button>
        <p className="flex items-start gap-2 text-sm text-ink-muted">
          <ShieldCheck aria-hidden className="mt-0.5 size-4 shrink-0" />
          Pagás en la página de Mercado Pago y después volvés acá.
        </p>
      </form>
    </>
  )
}
