import { QuoteDecision } from '../../../shared/booking/QuoteDecision'
import type { BookingAccess, BookingSummary } from '../../../shared/booking/types'
import { formatLongDate, formatTime } from '../../../shared/format/dates'
import { formatMoney } from '../../../shared/format/money'
import { Card } from '../../../shared/ui'
import { PARCEL_SIZE_LABELS, PARCEL_TYPE_LABELS, type Parcel } from '../../parcels'
import { useChangeBookingStatus } from '../hooks/useMyBooking'
import { BookingHeader } from './BookingHeader'
import { PhotoUploader } from './PhotoUploader'

export interface ParcelDetailsProps {
  readonly booking: BookingSummary
  readonly parcel: Parcel
  readonly access: BookingAccess
}

export function ParcelDetails({ booking, parcel, access }: ParcelDetailsProps) {
  const decide = useChangeBookingStatus(access)
  const title = `${PARCEL_TYPE_LABELS[parcel.type]} de paquete (${PARCEL_SIZE_LABELS[parcel.size]})`
  const photoCount = parcel.photoIds.length

  return (
    <Card>
      <article aria-label={title} className="flex flex-col gap-2">
        <BookingHeader title={title} booking={booking} />
        <p className="first-letter:uppercase">
          {formatLongDate(parcel.date)}, {formatTime(parcel.departureTime)}
        </p>
        <p className="text-slate-600">{parcel.route}</p>
        <p className="text-slate-600">{parcel.description}</p>
        <p className="text-slate-600">
          Recibe {parcel.recipientName} ({parcel.recipientPhone})
        </p>
        {parcel.cashEnvelope && parcel.declaredAmount !== null && (
          <p className="text-slate-600">Sobre con dinero: {formatMoney(parcel.declaredAmount)}</p>
        )}

        {parcel.status === 'REQUESTED' && (
          <p className="text-slate-600">Esperando la cotización de la empresa.</p>
        )}
        {parcel.quotedPrice !== null && (
          <p className="font-semibold">Precio: {formatMoney(parcel.quotedPrice)}</p>
        )}

        {photoCount > 0 && (
          <p className="text-slate-600">
            {photoCount === 1 ? '1 foto cargada.' : `${photoCount} fotos cargadas.`}
          </p>
        )}
        {parcel.status === 'REQUESTED' && (
          <PhotoUploader access={access} currentCount={photoCount} />
        )}

        <QuoteDecision
          status={parcel.status}
          onDecide={(decision) => decide.mutate(decision)}
          isPending={decide.isPending}
          error={decide.error}
          cancelLabel="Cancelar envío"
          cancelQuestion="¿Seguro que querés cancelar este envío?"
        />
      </article>
    </Card>
  )
}
