import { formatShortDate, formatTime } from '../../../shared/format/dates'
import type { AffectedBooking } from '../types'
import { BookingCode } from './BookingCode'
import { CustomerContact } from './CustomerContact'

/** Customers touched by an admin change, with their phone so Carlos can call them. */
export function AffectedBookingsList({
  bookings,
}: {
  readonly bookings: readonly AffectedBooking[]
}) {
  if (bookings.length === 0) {
    return <p>No había reservas.</p>
  }
  return (
    <ul className="mt-1 flex flex-col divide-y divide-current/15">
      {bookings.map((booking) => (
        <li key={booking.bookingId} className="flex flex-col gap-0.5 py-2 first:pt-0 last:pb-0">
          <CustomerContact
            label={`${booking.offeringName}, ${formatShortDate(booking.date)}${
              booking.departureTime ? ` ${formatTime(booking.departureTime)}` : ''
            }`}
            customer={{ name: booking.customerName, phone: booking.customerPhone }}
          />
          <BookingCode code={booking.bookingCode} />
        </li>
      ))}
    </ul>
  )
}
