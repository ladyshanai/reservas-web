import { useId } from 'react'
import { formatTime } from '../../../shared/format/dates'
import { Badge, Card } from '../../../shared/ui'
import type { Departure } from '../departures'
import { DoorToDoorBookingCard } from './DoorToDoorBookingCard'
import { OccupancyBar } from './OccupancyBar'

/** One departure: time, route and occupancy on top, and who travels in it below. */
export function DepartureGroup({ departure }: { readonly departure: Departure }) {
  const { departureTime, route, offeringName, slot, bookings } = departure
  const titleId = useId()
  return (
    <Card padding="none">
      <section aria-labelledby={titleId}>
        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 px-4 py-3 sm:px-5">
          <h3 id={titleId} className="flex min-w-0 items-baseline gap-2.5 text-ink">
            <span className="text-lg font-semibold tracking-tight tabular-nums">
              {formatTime(departureTime)}
            </span>{' '}
            <span className="min-w-0 font-medium">{route ?? offeringName}</span>
          </h3>
          {slot?.status === 'CANCELLED' && <Badge tone="danger">Salida cancelada</Badge>}
          {slot?.status === 'ACTIVE' && <OccupancyBar slot={slot} />}
        </div>
        {bookings.length === 0 ? (
          <p className="-mt-1.5 px-4 pb-3 text-sm text-ink-muted sm:px-5">
            Sin reservas con este estado.
          </p>
        ) : (
          <ul className="divide-y divide-line border-t border-line">
            {bookings.map((booking) => (
              <li key={booking.bookingId}>
                <DoorToDoorBookingCard booking={booking} />
              </li>
            ))}
          </ul>
        )}
      </section>
    </Card>
  )
}
