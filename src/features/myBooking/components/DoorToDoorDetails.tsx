import { Armchair, CalendarDays, MapPin, Route } from 'lucide-react'
import { formatTime, formatWeekdayDate } from '../../../shared/format/dates'
import { formatMoney } from '../../../shared/format/money'
import { Card, DetailList } from '../../../shared/ui'
import { PaymentPrompt, RefundNotice } from '../../payments'
import { heldPlace } from '../heldPlace'
import { useChangeBookingStatus } from '../hooks/useMyBooking'
import type { CustomerBooking } from '../types'
import { BookingHeader } from './BookingHeader'
import { CancelBooking } from './CancelBooking'

export interface DoorToDoorDetailsProps {
  readonly found: CustomerBooking
}

/** A regular trip: fixed price, the customer can only cancel it. */
export function DoorToDoorDetails({ found }: DoorToDoorDetailsProps) {
  const { booking, transfer } = found
  const changeStatus = useChangeBookingStatus(booking.code)
  return (
    <Card padding="lg">
      <article aria-label={booking.offeringName} className="flex flex-col gap-4">
        <BookingHeader title={booking.offeringName} booking={booking} />
        <DetailList
          items={[
            {
              icon: CalendarDays,
              label: 'Fecha',
              value: `${formatWeekdayDate(booking.date)}${booking.departureTime ? `, ${formatTime(booking.departureTime)}` : ''}`,
            },
            booking.route ? { icon: Route, label: 'Salida', value: booking.route } : null,
            transfer && {
              icon: MapPin,
              label: 'Recorrido',
              value: `${transfer.originAddress} → ${transfer.destinationAddress}${transfer.flightCode ? ` · Vuelo ${transfer.flightCode}` : ''}`,
            },
            {
              icon: Armchair,
              label: 'Lugares',
              value: `${booking.seats === 1 ? '1 lugar' : `${booking.seats} lugares`}${booking.appliedPrice !== null ? ` · ${formatMoney(booking.appliedPrice)}` : ''}`,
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
          label="Cancelar reserva"
          question="¿Seguro que querés cancelar esta reserva?"
          changeStatus={changeStatus}
        />
      </article>
    </Card>
  )
}
