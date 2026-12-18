import { formatLongDate, formatTime } from '../../../shared/format/dates'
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
    <ul className="flex flex-col gap-1">
      {bookings.map((booking) => (
        <li key={booking.bookingId}>
          <CustomerContact
            label={`${booking.offeringName}, ${formatLongDate(booking.date)}${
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
