import { useId } from 'react'
import { formatTime } from '../../../shared/format/dates'
import { useNow } from '../../../shared/hooks/useNow'
import { Badge, Card } from '../../../shared/ui'
import { departureAnchor } from '../links'
import { hasDeparted, type Departure } from '../departures'
import { DoorToDoorBookingCard } from './DoorToDoorBookingCard'
import { OccupancyBar } from './OccupancyBar'

/** One departure: time, route and occupancy on top, and who travels in it below. */
export function DepartureGroup({ departure }: { readonly departure: Departure }) {
  const { departureTime, route, offeringName, slot, bookings } = departure
  const titleId = useId()
  const now = useNow()
  // Unknown departure: the button stays and the backend has the last word.
  const hasLeft = slot !== null && hasDeparted(slot, now)
  return (
    <Card padding="none" id={slot ? departureAnchor(slot.id) : undefined} className="scroll-mt-18">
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
            {slot?.bookedSeats === 0 ? 'Sin reservas activas.' : 'Sin reservas con este estado.'}
          </p>
        ) : (
          <ul className="divide-y divide-line border-t border-line">
            {bookings.map((booking) => (
              <li key={booking.bookingId}>
                <DoorToDoorBookingCard booking={booking} hasLeft={hasLeft} />
              </li>
            ))}
          </ul>
        )}
      </section>
    </Card>
  )
}
