import { Banknote, CalendarDays, FileText, Package } from 'lucide-react'
import { StatusBadge } from '../../../shared/booking/StatusBadge'
import { formatTime, formatWeekdayDate } from '../../../shared/format/dates'
import { formatMoney } from '../../../shared/format/money'
import { DetailList } from '../../../shared/ui'
import { PARCEL_SIZE_LABELS, PARCEL_TYPE_LABELS } from '../../parcels'
import { isQuotable, nextParcelStep, parcelWaitingFor } from '../parcelSteps'
import { PARCEL_STATUS_LABELS } from '../statusLabels'
import type { AdminParcel } from '../types'
import { AdminCardLayout } from './AdminCardLayout'
import { AccessCodeButton } from './AccessCodeButton'
import { ParcelReceiptButton } from './AdminReceiptButtons'
import { BookingCode } from './BookingCode'
import { CancelParcelButton } from './CancelParcelButton'
import { ContactLinks } from './ContactLinks'
import { ParcelContacts } from './ParcelContacts'
import { ParcelPhotos } from './ParcelPhotos'
import { ParcelQuotePanel } from './ParcelQuotePanel'
import { ParcelStepButton } from './ParcelStepButton'
import { RouteLine } from './RouteLine'

/** A parcel on phones and tablets; from xl up the page shows ParcelTable. */
export function AdminParcelCard({ item }: { readonly item: AdminParcel }) {
  const { parcel, customer } = item
  const waitingFor = parcelWaitingFor(parcel.status)

  return (
    <AdminCardLayout
      label={`${PARCEL_TYPE_LABELS[parcel.type]} de ${customer.name}`}
      title={customer.name}
      headingLevel="h2"
      status={<StatusBadge status={parcel.status} labels={PARCEL_STATUS_LABELS.one} />}
      actions={
        isQuotable(parcel.status) ? (
          <ParcelQuotePanel parcel={parcel} />
        ) : (
          nextParcelStep(parcel.status) && (
            <div className="flex flex-col-reverse gap-2 sm:flex-row sm:items-start sm:justify-between">
              <CancelParcelButton parcel={parcel} />
              <div className="sm:ml-auto">
                <ParcelStepButton parcel={parcel} />
              </div>
            </div>
          )
        )
      }
    >
      <div className="-mt-2 flex flex-wrap items-center gap-x-4 gap-y-1">
        <ContactLinks customer={customer} />
        <BookingCode code={parcel.bookingCode} />
        <ParcelReceiptButton item={item} />
        <AccessCodeButton
          bookingId={parcel.bookingId}
          bookingCode={parcel.bookingCode}
          customerName={customer.name}
        />
      </div>
      {parcel.quotedPrice !== null && (
        <div>
          <p className="text-2xl font-semibold tracking-tight text-ink">
            <span className="sr-only">Precio: </span>
            {formatMoney(parcel.quotedPrice)}
          </p>
          {waitingFor && <p className="text-sm text-ink-muted">{waitingFor}</p>}
        </div>
      )}
      <DetailList
        items={[
          {
            icon: CalendarDays,
            label: 'Salida',
            value: (
              <>
                <span className="font-medium">
                  {formatWeekdayDate(parcel.date)}, {formatTime(parcel.departureTime)}
                </span>{' '}
                · {parcel.route}
              </>
            ),
          },
        ]}
      />
      <RouteLine origin={parcel.originAddress} destination={parcel.destinationAddress} />
      <div className="border-t border-line pt-3">
        <DetailList
          items={[
            {
              icon: Package,
              label: 'Paquete',
              value: `${PARCEL_TYPE_LABELS[parcel.type]} · ${PARCEL_SIZE_LABELS[parcel.size]}`,
            },
            { icon: FileText, label: 'Descripción', value: parcel.description },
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
          ]}
        />
      </div>
      <div className="border-t border-line pt-3">
        <ParcelContacts parcel={parcel} />
      </div>
      <ParcelPhotos parcelId={parcel.id} photoIds={parcel.photoIds} />
    </AdminCardLayout>
  )
}
