import { isCancellable } from '../../../shared/booking/bookingStatus'
import type { BookingAccess, BookingSummary } from '../../../shared/booking/types'
import { formatLongDate, formatTime } from '../../../shared/format/dates'
import { formatMoney } from '../../../shared/format/money'
import { Alert, Card, ConfirmButton } from '../../../shared/ui'
import { TRIP_DIRECTION_LABELS, type ExclusiveTrip } from '../../exclusiveTrips'
import { PaymentPrompt } from '../../payments'
import { useChangeBookingStatus } from '../hooks/useMyBooking'
import { BookingHeader } from './BookingHeader'

export interface ExclusiveTripDetailsProps {
  readonly booking: BookingSummary
  readonly trip: ExclusiveTrip
  readonly access: BookingAccess
}

/** An exclusive trip: fixed price per trip, the customer can only cancel it. */
export function ExclusiveTripDetails({ booking, trip, access }: ExclusiveTripDetailsProps) {
  const changeStatus = useChangeBookingStatus(access)
  const title = `Viaje exclusivo: ${TRIP_DIRECTION_LABELS[trip.direction]}`

  return (
    <Card>
      <article aria-label={title} className="flex flex-col gap-2">
        <BookingHeader title={title} booking={booking} />
        <p className="first-letter:uppercase">
          {formatLongDate(trip.date)}, {formatTime(trip.agreedTime ?? trip.requestedTime)}
        </p>
        <p className="text-slate-600">
          {trip.originAddress} → {trip.destinationAddress}
        </p>
        <p className="text-slate-600">
          {trip.passengers === 1 ? '1 pasajero' : `${trip.passengers} pasajeros`}
          {trip.flightCode && ` · Vuelo ${trip.flightCode}`}
        </p>
        {trip.quotedPrice !== null && (
          <p className="font-semibold">Precio: {formatMoney(trip.quotedPrice)}</p>
        )}

        <PaymentPrompt booking={booking} access={access} />
        {changeStatus.isError && <Alert tone="error">{changeStatus.error.message}</Alert>}
        {isCancellable(trip.status) && (
          <ConfirmButton
            label="Cancelar viaje"
            question="¿Seguro que querés cancelar este viaje exclusivo?"
            confirmLabel="Sí, cancelar"
            isLoading={changeStatus.isPending}
            onConfirm={() => changeStatus.mutate('CANCELLED')}
          />
        )}
      </article>
    </Card>
  )
}
