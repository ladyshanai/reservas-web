import { CalendarDays, MapPin, Users, Wallet } from 'lucide-react'
import { isCancellable } from '../../../shared/booking/bookingStatus'
import type { BookingAccess, BookingSummary } from '../../../shared/booking/types'
import { formatTime, formatWeekdayDate } from '../../../shared/format/dates'
import { formatMoney } from '../../../shared/format/money'
import { Alert, Card, ConfirmButton, DetailList } from '../../../shared/ui'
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
    <Card padding="lg">
      <article aria-label={title} className="flex flex-col gap-4">
        <BookingHeader title={title} booking={booking} />
        <DetailList
          items={[
            {
              icon: CalendarDays,
              label: 'Fecha',
              value: `${formatWeekdayDate(trip.date)}, ${formatTime(trip.agreedTime ?? trip.requestedTime)}`,
            },
            {
              icon: MapPin,
              label: 'Recorrido',
              value: `${trip.originAddress} → ${trip.destinationAddress}`,
            },
            {
              icon: Users,
              label: 'Pasajeros',
              value: `${trip.passengers === 1 ? '1 pasajero' : `${trip.passengers} pasajeros`}${trip.flightCode ? ` · Vuelo ${trip.flightCode}` : ''}`,
            },
            trip.quotedPrice !== null && {
              icon: Wallet,
              label: 'Precio',
              value: `Precio: ${formatMoney(trip.quotedPrice)}`,
            },
          ]}
        />

        <PaymentPrompt booking={booking} access={access} />
        {changeStatus.isError && <Alert tone="error">{changeStatus.error.message}</Alert>}
        {isCancellable(trip.status) && (
          <ConfirmButton
            label="Cancelar viaje"
            question="¿Seguro que querés cancelar este viaje exclusivo?"
            confirmLabel="Sí, cancelar"
            isLoading={changeStatus.isPending}
            variant="danger-ghost"
            onConfirm={() => changeStatus.mutate('CANCELLED')}
          />
        )}
      </article>
    </Card>
  )
}
