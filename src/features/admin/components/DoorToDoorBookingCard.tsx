import { Banknote, MapPin, Users } from 'lucide-react'
import { StatusBadge } from '../../../shared/booking/StatusBadge'
import { formatTime } from '../../../shared/format/dates'
import { formatMoney } from '../../../shared/format/money'
import { useToday } from '../../../shared/hooks/useToday'
import { DetailList } from '../../../shared/ui'
import { unpaidText } from '../unpaidText'
import { AccessCodeButton } from './AccessCodeButton'
import { DoorToDoorReceiptButton } from './AdminReceiptButtons'
import { BookingCode } from './BookingCode'
import { ContactLinks } from './ContactLinks'
import {
  DoorToDoorBookingActions,
  type DoorToDoorBookingActionsProps,
} from './DoorToDoorBookingActions'
import { PaymentNotice } from './PaymentNotice'

/** One passenger booking inside its departure: who travels, where to pick them up and drop them off. */
export function DoorToDoorBookingCard({ booking, hasLeft }: DoorToDoorBookingActionsProps) {
  const { customer, appliedPrice, paymentDueAt, paymentMethod } = booking
  const today = useToday()
  const isUnpaid = booking.status === 'PENDING_PAYMENT'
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
        <DoorToDoorReceiptButton booking={booking} />
        <AccessCodeButton
          bookingId={booking.bookingId}
          bookingCode={booking.bookingCode}
          customerName={customer.name}
        />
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
          appliedPrice !== null && {
            icon: Banknote,
            label: 'Total',
            value: [
              formatMoney(appliedPrice),
              isUnpaid && unpaidText(paymentMethod, paymentDueAt, today),
            ]
              .filter(Boolean)
              .join(' · '),
          },
        ]}
      />
      <PaymentNotice payment={booking.payment} />
      <DoorToDoorBookingActions booking={booking} hasLeft={hasLeft} />
    </article>
  )
}
