import { isCancellable } from '../../../shared/booking/bookingStatus'
import type { BookingAccess } from '../../../shared/booking/types'
import { formatLongDate, formatTime } from '../../../shared/format/dates'
import { formatMoney } from '../../../shared/format/money'
import { Alert, Card, ConfirmButton } from '../../../shared/ui'
import { PaymentPrompt } from '../../payments'
import { useChangeBookingStatus } from '../hooks/useMyBooking'
import type { CustomerBooking } from '../types'
import { BookingHeader } from './BookingHeader'

export interface DoorToDoorDetailsProps {
  readonly found: CustomerBooking
  readonly access: BookingAccess
}

/** A regular trip: fixed price, the customer can only cancel it. */
export function DoorToDoorDetails({
  found: { booking, transfer },
  access,
}: DoorToDoorDetailsProps) {
  const changeStatus = useChangeBookingStatus(access)
  return (
    <Card>
      <article aria-label={booking.offeringName} className="flex flex-col gap-2">
        <BookingHeader title={booking.offeringName} booking={booking} />
        <p className="first-letter:uppercase">
          {formatLongDate(booking.date)}
          {booking.departureTime && `, ${formatTime(booking.departureTime)}`}
        </p>
        {booking.route && <p className="text-slate-600">{booking.route}</p>}
        {transfer && (
          <p className="text-slate-600">
            {transfer.originAddress} → {transfer.destinationAddress}
            {transfer.flightCode && ` · Vuelo ${transfer.flightCode}`}
          </p>
        )}
        <p className="text-slate-600">
          {booking.seats === 1 ? '1 lugar' : `${booking.seats} lugares`}
          {booking.appliedPrice !== null && ` · ${formatMoney(booking.appliedPrice)}`}
        </p>

        <PaymentPrompt booking={booking} access={access} />
        {changeStatus.isError && <Alert tone="error">{changeStatus.error.message}</Alert>}
        {isCancellable(booking.status) && (
          <ConfirmButton
            label="Cancelar reserva"
            question="¿Seguro que querés cancelar esta reserva?"
            confirmLabel="Sí, cancelar"
            isLoading={changeStatus.isPending}
            onConfirm={() => changeStatus.mutate('CANCELLED')}
          />
        )}
      </article>
    </Card>
  )
}
