import { BOOKING_STATUS_LABELS } from '../../../shared/booking/bookingStatus'
import { formatTime } from '../../../shared/format/dates'
import { Card } from '../../../shared/ui'
import type { DoorToDoorBooking } from '../types'
import { BookingCode } from './BookingCode'
import { CustomerContact } from './CustomerContact'

/** One passenger booking: departure, who travels, where to pick them up and drop them off. */
export function DoorToDoorBookingCard({ booking }: { readonly booking: DoorToDoorBooking }) {
  const title = `${formatTime(booking.departureTime)} · ${booking.route ?? booking.offeringName}`
  return (
    <Card>
      <article aria-label={`${title} · ${booking.customer.name}`} className="flex flex-col gap-1">
        <div className="flex items-start justify-between gap-2">
          <h3 className="font-bold">{title}</h3>
          <span className="shrink-0 rounded-full bg-slate-100 px-2 py-0.5 text-sm">
            {BOOKING_STATUS_LABELS[booking.status]}
          </span>
        </div>
        <CustomerContact customer={booking.customer} label="Pasajero" />
        <BookingCode code={booking.bookingCode} />
        <p className="text-slate-600">
          {booking.seats === 1 ? '1 lugar' : `${booking.seats} lugares`}
        </p>
        <p className="text-slate-600">
          {booking.originAddress} → {booking.destinationAddress}
          {booking.flightCode && ` · Vuelo ${booking.flightCode}`}
        </p>
      </article>
    </Card>
  )
}
