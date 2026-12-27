import { CalendarDays, CircleDollarSign, Clock, User } from 'lucide-react'
import { useEffect, useRef } from 'react'
import { BookingCodeCard } from '../../../shared/booking/BookingCodeCard'
import { formatDeadline, formatTime, formatWeekdayDate } from '../../../shared/format/dates'
import { formatMoney } from '../../../shared/format/money'
import { useToday } from '../../../shared/hooks/useToday'
import { Alert, Button, DetailList } from '../../../shared/ui'
import type { ManualBooking } from '../types'
import { AccessCodeButton } from './AccessCodeButton'

export interface NewBookingResultProps {
  readonly created: ManualBooking
  readonly onShowDay: () => void
  readonly onAnother: () => void
}

/** The booking just made: what to tell the customer, above all the code and until when to pay. */
export function NewBookingResult({ created, onShowDay, onAnother }: NewBookingResultProps) {
  const { booking, bookingId } = created
  const today = useToday()
  const heading = useRef<HTMLHeadingElement>(null)
  // The form is gone, and the focus with it: move it here so the result is read out.
  useEffect(() => heading.current?.focus(), [])
  const seats = booking.seats === 1 ? '1 lugar' : `${booking.seats} lugares`

  return (
    <div className="flex flex-col gap-4">
      <h3 ref={heading} tabIndex={-1} className="font-semibold text-ink outline-none">
        Reserva creada, falta el pago
      </h3>
      <BookingCodeCard code={booking.code} title="Código para el cliente" />
      <DetailList
        items={[
          { icon: User, label: 'Cliente', value: booking.customer.name },
          { icon: CalendarDays, label: 'Día', value: formatWeekdayDate(booking.date) },
          {
            icon: Clock,
            label: 'Salida',
            value: [
              booking.departureTime && formatTime(booking.departureTime),
              booking.route,
              seats,
            ]
              .filter(Boolean)
              .join(' · '),
          },
          booking.appliedPrice !== null && {
            icon: CircleDollarSign,
            label: 'Total',
            value: formatMoney(booking.appliedPrice),
          },
        ]}
      />
      {booking.paymentDueAt && (
        <Alert tone="warning">
          El lugar queda guardado hasta las {formatDeadline(booking.paymentDueAt, today)}. Si el
          cliente no paga antes, se libera solo.
        </Alert>
      )}
      <p className="text-sm text-ink-muted">
        Para que vea la reserva y cómo pagarla, dale acceso ahora: le dictás un código y entra desde
        «Mis reservas». Si te paga a vos, registrá el cobro desde la lista.
      </p>
      <div>
        <AccessCodeButton
          bookingId={bookingId}
          bookingCode={booking.code}
          customerName={booking.customer.name}
          isNew
        />
      </div>
      <div className="flex flex-col gap-2 sm:flex-row sm:justify-end">
        <Button variant="secondary" onClick={onAnother}>
          Cargar otra
        </Button>
        <Button onClick={onShowDay}>Ver en la lista</Button>
      </div>
    </div>
  )
}
