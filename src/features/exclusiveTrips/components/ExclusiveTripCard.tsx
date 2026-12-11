import { QuoteDecision } from '../../../shared/booking/QuoteDecision'
import { StatusBadge } from '../../../shared/booking/StatusBadge'
import { formatLongDate, formatTime } from '../../../shared/format/dates'
import { formatMoney } from '../../../shared/format/money'
import { Card } from '../../../shared/ui'
import { useDecideExclusiveTrip } from '../hooks/useExclusiveTrips'
import { TRIP_DIRECTION_LABELS } from '../labels'
import type { ExclusiveTrip } from '../types'

export function ExclusiveTripCard({ trip }: { readonly trip: ExclusiveTrip }) {
  const decide = useDecideExclusiveTrip(trip.id)
  const title = `Viaje exclusivo, ${formatLongDate(trip.date)}`
  const time = trip.agreedTime ?? trip.requestedTime

  return (
    <Card>
      <article aria-label={title} className="flex flex-col gap-2">
        <div className="flex items-start justify-between gap-2">
          <h3 className="font-semibold">
            Viaje exclusivo: {TRIP_DIRECTION_LABELS[trip.direction]}
          </h3>
          <StatusBadge status={trip.status} />
        </div>
        <p className="first-letter:uppercase">
          {formatLongDate(trip.date)}, {formatTime(time)}
          {trip.agreedTime === null && ' (horario pedido)'}
        </p>
        <p className="text-slate-600">
          {trip.originAddress} → {trip.destinationAddress}
        </p>
        <p className="text-slate-600">
          {trip.passengers === 1 ? '1 pasajero' : `${trip.passengers} pasajeros`}
          {trip.flightCode && ` · Vuelo ${trip.flightCode}`}
        </p>

        {trip.status === 'REQUESTED' && (
          <p className="text-slate-600">Esperando la cotización de la empresa.</p>
        )}
        {trip.agreedTime !== null && trip.agreedTime !== trip.requestedTime && (
          <p className="font-medium">
            La empresa propone salir a las {formatTime(trip.agreedTime)} (pediste{' '}
            {formatTime(trip.requestedTime)}).
          </p>
        )}
        {trip.quotedPrice !== null && (
          <p className="font-semibold">Precio: {formatMoney(trip.quotedPrice)}</p>
        )}

        <QuoteDecision
          status={trip.status}
          onDecide={(decision) => decide.mutate(decision)}
          isPending={decide.isPending}
          error={decide.error}
          cancelLabel="Cancelar viaje"
          cancelQuestion="¿Seguro que querés cancelar este viaje exclusivo?"
        />
      </article>
    </Card>
  )
}
