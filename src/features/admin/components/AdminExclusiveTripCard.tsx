import { StatusBadge } from '../../../shared/booking/StatusBadge'
import { formatLongDate, formatTime } from '../../../shared/format/dates'
import { formatMoney } from '../../../shared/format/money'
import { Alert, Button, Card, ConfirmButton } from '../../../shared/ui'
import { TRIP_DIRECTION_LABELS } from '../../exclusiveTrips'
import { useChangeExclusiveTripStatus } from '../hooks/useAdmin'
import type { AdminExclusiveTrip } from '../types'
import { CustomerContact } from './CustomerContact'
import { TripQuoteForm } from './TripQuoteForm'

export function AdminExclusiveTripCard({ item }: { readonly item: AdminExclusiveTrip }) {
  const { trip, customer } = item
  const changeStatus = useChangeExclusiveTripStatus(trip.id)
  const isPendingQuote = trip.status === 'REQUESTED' || trip.status === 'QUOTED'
  const title = `Viaje exclusivo de ${customer.name}`

  return (
    <Card>
      <article aria-label={title} className="flex flex-col gap-2">
        <div className="flex items-start justify-between gap-2">
          <h3 className="font-semibold">Exclusivo: {TRIP_DIRECTION_LABELS[trip.direction]}</h3>
          <StatusBadge status={trip.status} />
        </div>
        <p className="first-letter:uppercase">
          {formatLongDate(trip.date)}, pidió {formatTime(trip.requestedTime)}
          {trip.agreedTime !== null && ` · acordado ${formatTime(trip.agreedTime)}`}
        </p>
        <CustomerContact customer={customer} />
        <p className="text-slate-600">
          {trip.originAddress} → {trip.destinationAddress}
        </p>
        <p className="text-slate-600">
          {trip.passengers === 1 ? '1 pasajero' : `${trip.passengers} pasajeros`}
          {trip.flightCode && ` · Vuelo ${trip.flightCode}`}
        </p>
        {trip.quotedPrice !== null && (
          <p className="font-semibold">Precio: {formatMoney(trip.quotedPrice)}</p>
        )}

        {changeStatus.isError && <Alert tone="error">{changeStatus.error.message}</Alert>}
        {isPendingQuote && (
          <>
            <TripQuoteForm trip={trip} />
            <ConfirmButton
              label="Rechazar pedido"
              question="¿Seguro que querés rechazar este pedido?"
              confirmLabel="Sí, rechazar"
              isLoading={changeStatus.isPending}
              onConfirm={() => changeStatus.mutate('REJECTED')}
            />
          </>
        )}
        {trip.status === 'CONFIRMED' && (
          <>
            <Button
              isLoading={changeStatus.isPending}
              onClick={() => changeStatus.mutate('COMPLETED')}
            >
              Marcar completado
            </Button>
            <ConfirmButton
              label="Cancelar viaje"
              question="¿Seguro que querés cancelar este viaje? Avisale al cliente."
              confirmLabel="Sí, cancelar"
              isLoading={changeStatus.isPending}
              onConfirm={() => changeStatus.mutate('CANCELLED')}
            />
          </>
        )}
      </article>
    </Card>
  )
}
