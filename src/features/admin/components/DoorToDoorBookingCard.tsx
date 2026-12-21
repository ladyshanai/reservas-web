import { MapPin, Users } from 'lucide-react'
import { StatusBadge } from '../../../shared/booking/StatusBadge'
import { formatTime } from '../../../shared/format/dates'
import { DetailList } from '../../../shared/ui'
import type { DoorToDoorBooking } from '../types'
import { AdminCardLayout } from './AdminCardLayout'
import { BookingCode } from './BookingCode'
import { CustomerContact } from './CustomerContact'

/** One passenger booking: departure, who travels, where to pick them up and drop them off. */
export function DoorToDoorBookingCard({ booking }: { readonly booking: DoorToDoorBooking }) {
  const title = `${formatTime(booking.departureTime)} · ${booking.route ?? booking.offeringName}`
  return (
    <AdminCardLayout
      label={`${title} · ${booking.customer.name}`}
      title={title}
      status={<StatusBadge status={booking.status} />}
    >
      <CustomerContact customer={booking.customer} label="Pasajero" />
      <BookingCode code={booking.bookingCode} />
      <DetailList
        items={[
          {
            icon: Users,
            label: 'Lugares',
            value: booking.seats === 1 ? '1 lugar' : `${booking.seats} lugares`,
          },
          {
            icon: MapPin,
            label: 'Recorrido',
            value: `${booking.originAddress} → ${booking.destinationAddress}${
              booking.flightCode ? ` · Vuelo ${booking.flightCode}` : ''
            }`,
          },
        ]}
      />
    </AdminCardLayout>
  )
}
