import { QuoteDecision } from '../../../shared/booking/QuoteDecision'
import { StatusBadge } from '../../../shared/booking/StatusBadge'
import { formatLongDate, formatTime } from '../../../shared/format/dates'
import { formatMoney } from '../../../shared/format/money'
import { Card } from '../../../shared/ui'
import { useDecideParcel } from '../hooks/useParcels'
import { PARCEL_SIZE_LABELS, PARCEL_TYPE_LABELS } from '../labels'
import type { Parcel } from '../types'
import { ParcelPhotos } from './ParcelPhotos'
import { PhotoUploader } from './PhotoUploader'

export function ParcelCard({ parcel }: { readonly parcel: Parcel }) {
  const decide = useDecideParcel(parcel.id)
  const title = `${PARCEL_TYPE_LABELS[parcel.type]} de paquete, ${formatLongDate(parcel.date)}`

  return (
    <Card>
      <article aria-label={title} className="flex flex-col gap-2">
        <div className="flex items-start justify-between gap-2">
          <h3 className="font-semibold">
            {PARCEL_TYPE_LABELS[parcel.type]} de paquete ({PARCEL_SIZE_LABELS[parcel.size]})
          </h3>
          <StatusBadge status={parcel.status} />
        </div>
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

        <ParcelPhotos parcelId={parcel.id} photoIds={parcel.photoIds} />

        {parcel.status === 'REQUESTED' && (
          <PhotoUploader parcelId={parcel.id} currentCount={parcel.photoIds.length} />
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
