import { Armchair, CalendarDays, MapPin, Route } from 'lucide-react'
import { isCancellable } from '../../../shared/booking/bookingStatus'
import type { BookingAccess } from '../../../shared/booking/types'
import { formatTime, formatWeekdayDate } from '../../../shared/format/dates'
import { formatMoney } from '../../../shared/format/money'
import { Alert, Card, ConfirmButton, DetailList } from '../../../shared/ui'
import { PaymentPrompt } from '../../payments'
import { useChangeBookingStatus } from '../hooks/useMyBooking'
import type { CustomerBooking } from '../types'
import { BookingHeader } from './BookingHeader'

export interface DoorToDoorDetailsProps {
  readonly found: CustomerBooking
  readonly access: BookingAccess
}

/** A regular trip: fixed price, the customer can only cancel it. */
export function DoorToDoorDetails({
  found: { booking, transfer },
  access,
}: DoorToDoorDetailsProps) {
  const changeStatus = useChangeBookingStatus(access)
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

        <PaymentPrompt booking={booking} access={access} />
        {changeStatus.isError && <Alert tone="error">{changeStatus.error.message}</Alert>}
        {isCancellable(booking.status) && (
          <ConfirmButton
            label="Cancelar reserva"
            question="¿Seguro que querés cancelar esta reserva?"
            confirmLabel="Sí, cancelar"
            isLoading={changeStatus.isPending}
            variant="danger-ghost"
            onConfirm={() => changeStatus.mutate('CANCELLED')}
          />
        )}
      </article>
    </Card>
  )
}
