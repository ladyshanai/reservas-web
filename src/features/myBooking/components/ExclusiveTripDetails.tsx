import { CalendarDays, MapPin, Users, Wallet } from 'lucide-react'
import { formatTime, formatWeekdayDate } from '../../../shared/format/dates'
import { formatMoney } from '../../../shared/format/money'
import { Card, DetailList } from '../../../shared/ui'
import type { CustomerExclusiveTrip } from '../../exclusiveTrips'
import { PaymentPrompt, RefundNotice } from '../../payments'
import { heldPlace } from '../heldPlace'
import { useChangeBookingStatus } from '../hooks/useMyBooking'
import type { CustomerBooking } from '../types'
import { BookingHeader } from './BookingHeader'
import { CancelBooking } from './CancelBooking'

export interface ExclusiveTripDetailsProps {
  readonly found: CustomerBooking
  readonly trip: CustomerExclusiveTrip
}

/** An exclusive trip: fixed price per trip, the customer can only cancel it. */
export function ExclusiveTripDetails({ found, trip }: ExclusiveTripDetailsProps) {
  const { booking } = found
  const changeStatus = useChangeBookingStatus(booking.code)
  const title = trip.route ? `Viaje exclusivo: ${trip.route}` : 'Viaje exclusivo'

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

        <PaymentPrompt
          booking={booking}
          options={found.paymentOptions}
          held={heldPlace(found.kind)}
        />
        <RefundNotice status={found.paymentStatus} amount={booking.appliedPrice} />
        <CancelBooking
          found={found}
          label="Cancelar viaje"
          question="¿Seguro que querés cancelar este viaje exclusivo?"
          changeStatus={changeStatus}
        />
      </article>
    </Card>
  )
}
