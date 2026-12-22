import { Banknote, CalendarDays, FileText, MapPin, Package, Tag } from 'lucide-react'
import { StatusBadge } from '../../../shared/booking/StatusBadge'
import { formatTime, formatWeekdayDate } from '../../../shared/format/dates'
import { formatMoney } from '../../../shared/format/money'
import { DetailList } from '../../../shared/ui'
import { PARCEL_SIZE_LABELS, PARCEL_TYPE_LABELS } from '../../parcels'
import { isQuotable, nextParcelStep } from '../parcelSteps'
import type { AdminParcel } from '../types'
import { AdminCardLayout } from './AdminCardLayout'
import { BookingCode } from './BookingCode'
import { ContactLinks } from './ContactLinks'
import { ParcelContacts } from './ParcelContacts'
import { ParcelPhotos } from './ParcelPhotos'
import { ParcelQuotePanel } from './ParcelQuotePanel'
import { ParcelStepButton } from './ParcelStepButton'

/** A parcel on phones and tablets; from xl up the page shows ParcelTable. */
export function AdminParcelCard({ item }: { readonly item: AdminParcel }) {
  const { parcel, customer } = item

  return (
    <AdminCardLayout
      label={`${PARCEL_TYPE_LABELS[parcel.type]} de ${customer.name}`}
      title={customer.name}
      headingLevel="h2"
      status={<StatusBadge status={parcel.status} />}
      actions={
        isQuotable(parcel.status) ? (
          <ParcelQuotePanel parcel={parcel} />
        ) : (
          nextParcelStep(parcel.status) && <ParcelStepButton parcel={parcel} />
        )
      }
    >
      <div className="-mt-2 flex flex-wrap items-center gap-x-4 gap-y-1">
        <ContactLinks customer={customer} />
        <BookingCode code={parcel.bookingCode} />
      </div>
      <DetailList
        items={[
          parcel.quotedPrice !== null && {
            icon: Tag,
            label: 'Precio',
            value: (
              <span className="text-base font-semibold">{formatMoney(parcel.quotedPrice)}</span>
            ),
          },
          {
            icon: Package,
            label: 'Paquete',
            value: `${PARCEL_TYPE_LABELS[parcel.type]} · ${PARCEL_SIZE_LABELS[parcel.size]}`,
          },
          {
            icon: CalendarDays,
            label: 'Salida',
            value: `${formatWeekdayDate(parcel.date)}, ${formatTime(parcel.departureTime)} · ${parcel.route}`,
          },
          {
            icon: MapPin,
            label: 'Recorrido',
            value: `${parcel.originAddress} → ${parcel.destinationAddress}`,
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
      <div className="border-t border-line pt-3">
        <ParcelContacts parcel={parcel} />
      </div>
      <ParcelPhotos parcelId={parcel.id} photoIds={parcel.photoIds} />
    </AdminCardLayout>
  )
}
