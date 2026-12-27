import { zodResolver } from '@hookform/resolvers/zod'
import { CalendarDays, KeyRound, Ticket } from 'lucide-react'
import { useForm } from 'react-hook-form'
import { CUSTOMER_STATUS_LABELS } from '../customerStatus'
import { StatusBadge } from '../../../shared/booking/StatusBadge'
import type { PublicBooking } from '../../../shared/booking/types'
import { formatBookingCode, normalizeBookingCode } from '../../../shared/format/bookingCode'
import { formatWeekdayDate } from '../../../shared/format/dates'
import { Alert, Button, Card, DetailList, TextField } from '../../../shared/ui'
import { useRedeemAccessCode } from '../hooks/useMyBooking'
import { accessCodeSchema, type AccessCodeFormValues } from '../schemas'

/** What anyone with the code sees, and how its customer gets the rest on this device. */
export function PublicBookingCard({ booking }: { readonly booking: PublicBooking }) {
  const redeem = useRedeemAccessCode(booking.code)
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<AccessCodeFormValues>({
    resolver: zodResolver(accessCodeSchema),
    defaultValues: { accessCode: '' },
  })

  return (
    <Card padding="lg">
      <article
        aria-label={`Reserva ${formatBookingCode(booking.code)}`}
        className="flex flex-col gap-5"
      >
        <div className="flex items-start justify-between gap-3 border-b border-line pb-4">
          <h2 className="font-mono text-lg font-semibold tracking-wider">
            {formatBookingCode(booking.code)}
          </h2>
          <StatusBadge status={booking.status} labels={CUSTOMER_STATUS_LABELS} />
        </div>
        <DetailList
          items={[
            { icon: Ticket, label: 'Servicio', value: booking.offeringName },
            { icon: CalendarDays, label: 'Fecha', value: formatWeekdayDate(booking.date) },
          ]}
        />
        <form
          className="flex flex-col gap-4 border-t border-line pt-4"
          onSubmit={handleSubmit(({ accessCode }) =>
            redeem.mutate(normalizeBookingCode(accessCode) ?? accessCode),
          )}
          noValidate
        >
          <div className="flex flex-col gap-1">
            <h3 className="font-semibold text-ink">¿Es tu reserva?</h3>
            <p className="text-sm text-ink-muted">
              Para ver los datos, pagarla o cancelarla en este dispositivo hace falta un código de
              acceso. Pedilo con «Usar en otro dispositivo» desde donde reservaste, o a la empresa.
            </p>
          </div>
          {redeem.isError && <Alert tone="error">{redeem.error.message}</Alert>}
          <TextField
            label="Código de acceso"
            autoCapitalize="characters"
            autoComplete="off"
            spellCheck={false}
            hint="No es el código de reserva: es otro, que vence en minutos y sirve una sola vez."
            error={errors.accessCode?.message}
            {...register('accessCode')}
          />
          <Button type="submit" fullWidth icon={KeyRound} isLoading={redeem.isPending}>
            Entrar a mi reserva
          </Button>
        </form>
      </article>
    </Card>
  )
}
