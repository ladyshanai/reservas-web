import { CalendarDays, MapPin, Tag, Users } from 'lucide-react'
import { StatusBadge } from '../../../shared/booking/StatusBadge'
import { formatTime, formatWeekdayDate } from '../../../shared/format/dates'
import { formatMoney } from '../../../shared/format/money'
import { Alert, Button, ConfirmButton, DetailList } from '../../../shared/ui'
import { TRIP_DIRECTION_LABELS } from '../../exclusiveTrips'
import { useChangeExclusiveTripStatus } from '../hooks/useAdmin'
import type { AdminExclusiveTrip } from '../types'
import { AdminCardLayout } from './AdminCardLayout'
import { BookingCode } from './BookingCode'
import { CustomerContact } from './CustomerContact'

export function AdminExclusiveTripCard({ item }: { readonly item: AdminExclusiveTrip }) {
  const { trip, customer } = item
  const changeStatus = useChangeExclusiveTripStatus(trip.id)
  // Trips are booked at a fixed price; only requests made before that can still be waiting.
  const isOldRequest = trip.status === 'REQUESTED' || trip.status === 'QUOTED'
  const isConfirmed = trip.status === 'CONFIRMED'

  return (
    <AdminCardLayout
      label={`Viaje exclusivo de ${customer.name}`}
      title={`Exclusivo: ${TRIP_DIRECTION_LABELS[trip.direction]}`}
      headingLevel="h2"
      status={<StatusBadge status={trip.status} />}
      actions={
        (isOldRequest || isConfirmed) && (
          <>
            {changeStatus.isError && <Alert tone="error">{changeStatus.error.message}</Alert>}
            {isOldRequest && (
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <p className="text-sm text-ink-muted">Pedido anterior a los precios fijos.</p>
                <ConfirmButton
                  label="Rechazar pedido"
                  question="¿Seguro que querés rechazar este pedido?"
                  confirmLabel="Sí, rechazar"
                  variant="danger-ghost"
                  isLoading={changeStatus.isPending}
                  onConfirm={() => changeStatus.mutate('REJECTED')}
                />
              </div>
            )}
            {isConfirmed && (
              <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
                <ConfirmButton
                  label="Cancelar viaje"
                  question="¿Seguro que querés cancelar este viaje? Avisale al cliente."
                  confirmLabel="Sí, cancelar"
                  variant="danger-ghost"
                  isLoading={changeStatus.isPending}
                  onConfirm={() => changeStatus.mutate('CANCELLED')}
                />
                <Button
                  isLoading={changeStatus.isPending}
                  onClick={() => changeStatus.mutate('COMPLETED')}
                >
                  Marcar completado
                </Button>
              </div>
            )}
          </>
        )
      }
    >
      <CustomerContact customer={customer} />
      <BookingCode code={trip.bookingCode} />
      <DetailList
        items={[
          {
            icon: CalendarDays,
            label: 'Fecha y hora',
            value: `${formatWeekdayDate(trip.date)}, pidió ${formatTime(trip.requestedTime)}${
              trip.agreedTime !== null ? ` · acordado ${formatTime(trip.agreedTime)}` : ''
            }`,
          },
          {
            icon: MapPin,
            label: 'Recorrido',
            value: `${trip.originAddress} → ${trip.destinationAddress}`,
          },
          {
            icon: Users,
            label: 'Pasajeros',
            value: `${trip.passengers === 1 ? '1 pasajero' : `${trip.passengers} pasajeros`}${
              trip.flightCode ? ` · Vuelo ${trip.flightCode}` : ''
            }`,
          },
          trip.quotedPrice !== null && {
            icon: Tag,
            label: 'Precio',
            value: <span className="font-semibold">Precio: {formatMoney(trip.quotedPrice)}</span>,
          },
        ]}
      />
    </AdminCardLayout>
  )
}
