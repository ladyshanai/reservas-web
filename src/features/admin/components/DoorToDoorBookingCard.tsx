import { MapPin, Users } from 'lucide-react'
import { StatusBadge } from '../../../shared/booking/StatusBadge'
import { formatTime } from '../../../shared/format/dates'
import { DetailList } from '../../../shared/ui'
import type { DoorToDoorBooking } from '../types'
import { BookingCode } from './BookingCode'
import { ContactLinks } from './ContactLinks'

/** One passenger booking inside its departure: who travels, where to pick them up and drop them off. */
export function DoorToDoorBookingCard({ booking }: { readonly booking: DoorToDoorBooking }) {
  const { customer } = booking
  const departure = `${formatTime(booking.departureTime)} · ${booking.route ?? booking.offeringName}`
  return (
    <article
      aria-label={`${departure} · ${customer.name}`}
      className="flex flex-col gap-2 px-4 py-3.5 sm:px-5"
    >
      <div className="flex items-start justify-between gap-3">
        <h4 className="min-w-0 font-semibold text-ink">{customer.name}</h4>
        <StatusBadge status={booking.status} />
      </div>
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
        <ContactLinks customer={customer} />
        <BookingCode code={booking.bookingCode} />
      </div>
      <DetailList
        items={[
          {
            icon: MapPin,
            label: 'Recorrido',
            value: `${booking.originAddress} → ${booking.destinationAddress}${
              booking.flightCode ? ` · Vuelo ${booking.flightCode}` : ''
            }`,
          },
          {
            icon: Users,
            label: 'Lugares',
            value: booking.seats === 1 ? '1 lugar' : `${booking.seats} lugares`,
          },
        ]}
      />
    </article>
  )
}
