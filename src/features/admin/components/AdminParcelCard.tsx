import { Banknote, CalendarDays, FileText, MapPin, Tag } from 'lucide-react'
import { StatusBadge } from '../../../shared/booking/StatusBadge'
import { formatTime, formatWeekdayDate } from '../../../shared/format/dates'
import { formatMoney } from '../../../shared/format/money'
import { Alert, Button, ConfirmButton, DetailList } from '../../../shared/ui'
import { PARCEL_SIZE_LABELS, PARCEL_TYPE_LABELS, useParcelBasePrices } from '../../parcels'
import { useChangeParcelStatus } from '../hooks/useAdmin'
import type { AdminParcel } from '../types'
import { AdminCardLayout } from './AdminCardLayout'
import { BookingCode } from './BookingCode'
import { CustomerContact } from './CustomerContact'
import { ParcelPhotos } from './ParcelPhotos'
import { ParcelQuoteForm } from './ParcelQuoteForm'

export function AdminParcelCard({ item }: { readonly item: AdminParcel }) {
  const { parcel, customer } = item
  const changeStatus = useChangeParcelStatus(parcel.id)
  const basePrice = useParcelBasePrices().priceOn(parcel.date, parcel.size)
  const isPendingQuote = parcel.status === 'REQUESTED' || parcel.status === 'QUOTED'
  const hasActions =
    isPendingQuote || parcel.status === 'CONFIRMED' || parcel.status === 'PICKED_UP'

  return (
    <AdminCardLayout
      label={`${PARCEL_TYPE_LABELS[parcel.type]} de ${customer.name}`}
      title={`${PARCEL_TYPE_LABELS[parcel.type]} (${PARCEL_SIZE_LABELS[parcel.size]})`}
      headingLevel="h2"
      status={<StatusBadge status={parcel.status} />}
      actions={
        hasActions && (
          <>
            {changeStatus.isError && <Alert tone="error">{changeStatus.error.message}</Alert>}
            {isPendingQuote && (
              <>
                <ParcelQuoteForm
                  key={basePrice}
                  parcelId={parcel.id}
                  currentPrice={parcel.quotedPrice}
                  basePrice={basePrice}
                />
                <div className="flex sm:justify-end">
                  <ConfirmButton
                    label="Rechazar pedido"
                    question="¿Seguro que querés rechazar este pedido?"
                    confirmLabel="Sí, rechazar"
                    variant="danger-ghost"
                    isLoading={changeStatus.isPending}
                    onConfirm={() => changeStatus.mutate('REJECTED')}
                  />
                </div>
              </>
            )}
            {parcel.status === 'CONFIRMED' && (
              <div className="flex sm:justify-end">
                <Button
                  isLoading={changeStatus.isPending}
                  onClick={() => changeStatus.mutate('PICKED_UP')}
                >
                  Marcar retirado
                </Button>
              </div>
            )}
            {parcel.status === 'PICKED_UP' && (
              <div className="flex sm:justify-end">
                <Button
                  isLoading={changeStatus.isPending}
                  onClick={() => changeStatus.mutate('COMPLETED')}
                >
                  Marcar entregado
                </Button>
              </div>
            )}
          </>
        )
      }
    >
      <CustomerContact customer={customer} />
      <BookingCode code={parcel.bookingCode} />
      <DetailList
        items={[
          {
            icon: CalendarDays,
            label: 'Salida',
            value: `${formatWeekdayDate(parcel.date)}, ${formatTime(parcel.departureTime)} · ${parcel.route}`,
          },
          { icon: FileText, label: 'Descripción', value: parcel.description },
          {
            icon: MapPin,
            label: 'Recorrido',
            value: `${parcel.originAddress} → ${parcel.destinationAddress}`,
          },
          parcel.cashEnvelope &&
            parcel.declaredAmount !== null && {
              icon: Banknote,
              label: 'Dinero declarado',
              value: (
                <span className="font-medium">
                  Sobre con dinero: {formatMoney(parcel.declaredAmount)}
                </span>
              ),
            },
          parcel.quotedPrice !== null && {
            icon: Tag,
            label: 'Precio',
            value: <span className="font-semibold">Precio: {formatMoney(parcel.quotedPrice)}</span>,
          },
        ]}
      />
      <div className="flex flex-col gap-1 border-t border-line pt-3">
        <CustomerContact
          label="Entrega"
          customer={{ name: parcel.senderName, phone: parcel.senderPhone }}
        />
        <CustomerContact
          label="Recibe"
          customer={{ name: parcel.recipientName, phone: parcel.recipientPhone }}
        />
      </div>
      <ParcelPhotos parcelId={parcel.id} photoIds={parcel.photoIds} />
    </AdminCardLayout>
  )
}
