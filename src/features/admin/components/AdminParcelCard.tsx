import { StatusBadge } from '../../../shared/booking/StatusBadge'
import { formatLongDate, formatTime } from '../../../shared/format/dates'
import { formatMoney } from '../../../shared/format/money'
import { Alert, Button, Card, ConfirmButton } from '../../../shared/ui'
import { PARCEL_SIZE_LABELS, PARCEL_TYPE_LABELS, useParcelBasePrices } from '../../parcels'
import { ParcelPhotos } from './ParcelPhotos'
import { useChangeParcelStatus } from '../hooks/useAdmin'
import type { AdminParcel } from '../types'
import { BookingCode } from './BookingCode'
import { CustomerContact } from './CustomerContact'
import { ParcelQuoteForm } from './ParcelQuoteForm'

export function AdminParcelCard({ item }: { readonly item: AdminParcel }) {
  const { parcel, customer } = item
  const changeStatus = useChangeParcelStatus(parcel.id)
  const basePrice = useParcelBasePrices().priceOn(parcel.date, parcel.size)
  const isPendingQuote = parcel.status === 'REQUESTED' || parcel.status === 'QUOTED'
  const title = `${PARCEL_TYPE_LABELS[parcel.type]} de ${customer.name}`

  return (
    <Card>
      <article aria-label={title} className="flex flex-col gap-2">
        <div className="flex items-start justify-between gap-2">
          <h3 className="font-semibold">
            {PARCEL_TYPE_LABELS[parcel.type]} ({PARCEL_SIZE_LABELS[parcel.size]})
          </h3>
          <StatusBadge status={parcel.status} />
        </div>
        <p className="first-letter:uppercase">
          {formatLongDate(parcel.date)}, {formatTime(parcel.departureTime)} · {parcel.route}
        </p>
        <CustomerContact customer={customer} />
        <BookingCode code={parcel.bookingCode} />
        <p className="text-slate-600">{parcel.description}</p>
        <p className="text-slate-600">
          {parcel.originAddress} → {parcel.destinationAddress}
        </p>
        <CustomerContact
          label="Entrega"
          customer={{ name: parcel.senderName, phone: parcel.senderPhone }}
        />
        <CustomerContact
          label="Recibe"
          customer={{ name: parcel.recipientName, phone: parcel.recipientPhone }}
        />
        {parcel.cashEnvelope && parcel.declaredAmount !== null && (
          <p className="font-medium">Sobre con dinero: {formatMoney(parcel.declaredAmount)}</p>
        )}
        {parcel.quotedPrice !== null && (
          <p className="font-semibold">Precio: {formatMoney(parcel.quotedPrice)}</p>
        )}
        <ParcelPhotos parcelId={parcel.id} photoIds={parcel.photoIds} />

        {changeStatus.isError && <Alert tone="error">{changeStatus.error.message}</Alert>}
        {isPendingQuote && (
          <>
            <ParcelQuoteForm
              key={basePrice}
              parcelId={parcel.id}
              currentPrice={parcel.quotedPrice}
              basePrice={basePrice}
            />
            <ConfirmButton
              label="Rechazar pedido"
              question="¿Seguro que querés rechazar este pedido?"
              confirmLabel="Sí, rechazar"
              isLoading={changeStatus.isPending}
              onConfirm={() => changeStatus.mutate('REJECTED')}
            />
          </>
        )}
        {parcel.status === 'CONFIRMED' && (
          <Button
            isLoading={changeStatus.isPending}
            onClick={() => changeStatus.mutate('PICKED_UP')}
          >
            Marcar retirado
          </Button>
        )}
        {parcel.status === 'PICKED_UP' && (
          <Button
            isLoading={changeStatus.isPending}
            onClick={() => changeStatus.mutate('COMPLETED')}
          >
            Marcar entregado
          </Button>
        )}
      </article>
    </Card>
  )
}
