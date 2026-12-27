import { CalendarDays, Car, Users } from 'lucide-react'
import { StatusBadge } from '../../../shared/booking/StatusBadge'
import { formatTime, formatWeekdayDate } from '../../../shared/format/dates'
import { formatMoney } from '../../../shared/format/money'
import { useToday } from '../../../shared/hooks/useToday'
import { DetailList } from '../../../shared/ui'
import type { ExclusiveTrip } from '../../exclusiveTrips'
import { TRIP_STATUS_LABELS } from '../statusLabels'
import { hasTripActions, tripWaitingFor } from '../tripSteps'
import type { AdminExclusiveTrip } from '../types'
import { unpaidText } from '../unpaidText'
import { AdminCardLayout } from './AdminCardLayout'
import { AccessCodeButton } from './AccessCodeButton'
import { ExclusiveTripReceiptButton } from './AdminReceiptButtons'
import { BookingCode } from './BookingCode'
import { ContactLinks } from './ContactLinks'
import { ExclusiveTripActions } from './ExclusiveTripActions'
import { PaymentNotice } from './PaymentNotice'
import { RecordPaymentButton } from './RecordPaymentButton'
import { RefundButton } from './RefundButton'
import { RouteLine } from './RouteLine'

/** "08:30", or "09:00 (pidió 08:30)" on old trips where the company agreed another time. */
function timeOf({ requestedTime, agreedTime }: ExclusiveTrip): string {
  const requested = formatTime(requestedTime)
  return agreedTime === null ? requested : `${formatTime(agreedTime)} (pidió ${requested})`
}

function actionsOf({ trip, customer, payment, paymentMethod }: AdminExclusiveTrip) {
  if (payment?.refundable && trip.quotedPrice !== null) {
    return (
      <RefundButton
        bookingId={trip.bookingId}
        customerName={customer.name}
        amount={trip.quotedPrice}
      />
    )
  }
  if (trip.status === 'PENDING_PAYMENT' && trip.quotedPrice !== null) {
    return (
      <div className="flex sm:justify-end">
        <RecordPaymentButton
          bookingId={trip.bookingId}
          customerName={customer.name}
          amount={trip.quotedPrice}
          chosenMethod={paymentMethod}
        />
      </div>
    )
  }
  return hasTripActions(trip.status) && <ExclusiveTripActions trip={trip} payment={payment} />
}

export function AdminExclusiveTripCard({ item }: { readonly item: AdminExclusiveTrip }) {
  const { trip, customer, payment, paymentDueAt, paymentMethod } = item
  const today = useToday()
  const waitingFor = tripWaitingFor(trip.status)

  return (
    <AdminCardLayout
      label={`Viaje exclusivo de ${customer.name}`}
      title={customer.name}
      headingLevel="h2"
      status={<StatusBadge status={trip.status} labels={TRIP_STATUS_LABELS.one} />}
      actions={actionsOf(item)}
    >
      <div className="-mt-2 flex flex-wrap items-center gap-x-4 gap-y-1">
        <ContactLinks customer={customer} />
        <BookingCode code={trip.bookingCode} />
        <ExclusiveTripReceiptButton item={item} />
        <AccessCodeButton
          bookingId={trip.bookingId}
          bookingCode={trip.bookingCode}
          customerName={customer.name}
        />
      </div>
      {trip.quotedPrice !== null && (
        <div>
          <p className="text-2xl font-semibold tracking-tight text-ink">
            <span className="sr-only">Precio: </span>
            {formatMoney(trip.quotedPrice)}
          </p>
          {waitingFor && (
            <p className="text-sm text-ink-muted">
              {waitingFor} {unpaidText(paymentMethod, paymentDueAt, today)}
            </p>
          )}
        </div>
      )}
      <PaymentNotice payment={payment} />
      <DetailList
        items={[
          {
            icon: CalendarDays,
            label: 'Fecha y hora',
            value: (
              <span className="font-medium">
                {formatWeekdayDate(trip.date)}, {timeOf(trip)}
              </span>
            ),
          },
        ]}
      />
      <RouteLine origin={trip.originAddress} destination={trip.destinationAddress} />
      <div className="border-t border-line pt-3">
        <DetailList
          items={[
            {
              icon: Users,
              label: 'Pasajeros',
              value: `${trip.passengers === 1 ? '1 pasajero' : `${trip.passengers} pasajeros`}${
                trip.flightCode ? ` · Vuelo ${trip.flightCode}` : ''
              }`,
            },
            trip.route !== null && { icon: Car, label: 'Recorrido', value: trip.route },
          ]}
        />
      </div>
    </AdminCardLayout>
  )
}
