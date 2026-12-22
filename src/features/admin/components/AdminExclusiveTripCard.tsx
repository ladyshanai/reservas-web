import { CalendarDays, Car, Users } from 'lucide-react'
import { StatusBadge } from '../../../shared/booking/StatusBadge'
import { formatTime, formatWeekdayDate } from '../../../shared/format/dates'
import { formatMoney } from '../../../shared/format/money'
import { DetailList } from '../../../shared/ui'
import { TRIP_DIRECTION_LABELS, type ExclusiveTrip } from '../../exclusiveTrips'
import { hasTripActions } from '../tripSteps'
import type { AdminExclusiveTrip } from '../types'
import { AdminCardLayout } from './AdminCardLayout'
import { BookingCode } from './BookingCode'
import { ContactLinks } from './ContactLinks'
import { ExclusiveTripActions } from './ExclusiveTripActions'
import { RouteLine } from './RouteLine'

/** "08:30", or "09:00 (pidió 08:30)" on old trips where the company agreed another time. */
function timeOf({ requestedTime, agreedTime }: ExclusiveTrip): string {
  const requested = formatTime(requestedTime)
  return agreedTime === null ? requested : `${formatTime(agreedTime)} (pidió ${requested})`
}

export function AdminExclusiveTripCard({ item }: { readonly item: AdminExclusiveTrip }) {
  const { trip, customer } = item

  return (
    <AdminCardLayout
      label={`Viaje exclusivo de ${customer.name}`}
      title={customer.name}
      headingLevel="h2"
      status={<StatusBadge status={trip.status} />}
      actions={hasTripActions(trip.status) && <ExclusiveTripActions trip={trip} />}
    >
      <div className="-mt-2 flex flex-wrap items-center gap-x-4 gap-y-1">
        <ContactLinks customer={customer} />
        <BookingCode code={trip.bookingCode} />
      </div>
      {trip.quotedPrice !== null && (
        <p className="text-2xl font-semibold tracking-tight text-ink">
          <span className="sr-only">Precio: </span>
          {formatMoney(trip.quotedPrice)}
        </p>
      )}
      <RouteLine origin={trip.originAddress} destination={trip.destinationAddress} />
      <div className="border-t border-line pt-3">
        <DetailList
          items={[
            {
              icon: CalendarDays,
              label: 'Fecha y hora',
              value: (
                <span className="font-medium">
                  {formatWeekdayDate(trip.date)}, {timeOf(trip)}
                </span>
              ),
            },
            {
              icon: Users,
              label: 'Pasajeros',
              value: `${trip.passengers === 1 ? '1 pasajero' : `${trip.passengers} pasajeros`}${
                trip.flightCode ? ` · Vuelo ${trip.flightCode}` : ''
              }`,
            },
            { icon: Car, label: 'Tipo de viaje', value: TRIP_DIRECTION_LABELS[trip.direction] },
          ]}
        />
      </div>
    </AdminCardLayout>
  )
}
