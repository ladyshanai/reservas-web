import { ChevronDown } from 'lucide-react'
import { useId, useState } from 'react'
import { StatusBadge } from '../../../shared/booking/StatusBadge'
import { formatTime, formatWeekdayDate } from '../../../shared/format/dates'
import { formatMoney } from '../../../shared/format/money'
import { Button } from '../../../shared/ui'
import { classNames } from '../../../shared/ui/classNames'
import { PARCEL_SIZE_LABELS, PARCEL_TYPE_LABELS } from '../../parcels'
import { isQuotable, parcelWaitingFor } from '../parcelSteps'
import { PARCEL_STATUS_LABELS } from '../statusLabels'
import type { AdminParcel } from '../types'
import { AccessCodeButton } from './AccessCodeButton'
import { ParcelReceiptButton } from './AdminReceiptButtons'
import { BookingCode } from './BookingCode'
import { CancelParcelButton } from './CancelParcelButton'
import { ContactLinks } from './ContactLinks'
import { ParcelContacts } from './ParcelContacts'
import { ParcelPhotos } from './ParcelPhotos'
import { ParcelQuotePanel } from './ParcelQuotePanel'
import { ParcelStepButton } from './ParcelStepButton'

const CELL_CLASSES = 'px-4 py-3 align-top'

/** What the detail row was opened for: only reading, or quoting (the cursor goes to the price). */
type OpenFor = 'details' | 'quote'

export function ParcelTableRow({ item }: { readonly item: AdminParcel }) {
  const { parcel, customer } = item
  const [openFor, setOpenFor] = useState<OpenFor | null>(null)
  const detailId = useId()
  const isOpen = openFor !== null
  const waitingFor = parcelWaitingFor(parcel.status)
  const canQuote = isQuotable(parcel.status)

  return (
    <>
      <tr className="border-t border-line first:border-t-0">
        <th scope="row" className={classNames(CELL_CLASSES, 'text-left font-normal')}>
          <div className="flex flex-col gap-1 break-words">
            <p className="font-semibold">{customer.name}</p>
            <ContactLinks customer={{ phone: customer.phone }} />
            <BookingCode code={parcel.bookingCode} />
          </div>
        </th>
        <td className={CELL_CLASSES}>
          <p className="font-medium">
            {PARCEL_TYPE_LABELS[parcel.type]} · {PARCEL_SIZE_LABELS[parcel.size]}
          </p>
          <p className="line-clamp-2 break-words text-ink-muted">{parcel.description}</p>
          {parcel.cashEnvelope && parcel.declaredAmount !== null && (
            <p className="font-medium">Sobre con dinero: {formatMoney(parcel.declaredAmount)}</p>
          )}
        </td>
        <td className={CELL_CLASSES}>
          <p className="font-medium first-letter:uppercase">
            {formatWeekdayDate(parcel.date)}, {formatTime(parcel.departureTime)}
          </p>
          <p className="text-ink-muted">{parcel.route}</p>
          <p className="break-words">
            {parcel.originAddress} → {parcel.destinationAddress}
          </p>
        </td>
        <td className={CELL_CLASSES}>
          <div className="flex flex-col items-start gap-1.5">
            <StatusBadge status={parcel.status} labels={PARCEL_STATUS_LABELS.one} />
            {parcel.quotedPrice !== null && (
              <span className="text-base font-semibold">{formatMoney(parcel.quotedPrice)}</span>
            )}
            {waitingFor && <span className="text-xs text-ink-muted">{waitingFor}</span>}
          </div>
        </td>
        <td className={CELL_CLASSES}>
          <div className="flex items-start justify-end gap-1">
            {canQuote ? (
              <Button
                variant={parcel.status === 'REQUESTED' ? 'primary' : 'secondary'}
                aria-expanded={isOpen}
                aria-controls={isOpen ? detailId : undefined}
                onClick={() => setOpenFor(openFor === 'quote' ? null : 'quote')}
              >
                {parcel.status === 'REQUESTED' ? 'Cotizar' : 'Corregir precio'}
              </Button>
            ) : (
              <ParcelStepButton parcel={parcel} />
            )}
            <button
              type="button"
              aria-label={`Detalle de ${customer.name}`}
              aria-expanded={isOpen}
              aria-controls={isOpen ? detailId : undefined}
              onClick={() => setOpenFor(isOpen ? null : 'details')}
              className="focus-ring flex size-11 shrink-0 items-center justify-center rounded-lg text-ink-muted transition-colors hover:bg-surface-muted hover:text-ink"
            >
              <ChevronDown
                aria-hidden
                className={classNames('size-5 transition-transform', isOpen && 'rotate-180')}
              />
            </button>
          </div>
        </td>
      </tr>
      {isOpen && (
        <tr id={detailId} className="border-t border-line bg-canvas">
          <td colSpan={5} className="px-4 py-4">
            <div className="grid grid-cols-2 items-start gap-6">
              <div className="flex flex-col gap-3">
                <p className="break-words">{parcel.description}</p>
                <ParcelContacts parcel={parcel} />
                {customer.email && (
                  <p>
                    <span className="text-ink-muted">Cliente:</span>{' '}
                    <ContactLinks customer={customer} />
                  </p>
                )}
                <ParcelPhotos parcelId={parcel.id} photoIds={parcel.photoIds} />
              </div>
              <div className="flex flex-wrap items-start justify-end gap-2">
                <ParcelReceiptButton item={item} />
                <AccessCodeButton
                  bookingId={parcel.bookingId}
                  bookingCode={parcel.bookingCode}
                  customerName={customer.name}
                />
                <CancelParcelButton parcel={parcel} />
              </div>
              {canQuote && (
                <ParcelQuotePanel
                  key={openFor}
                  parcel={parcel}
                  focusesPrice={openFor === 'quote'}
                />
              )}
            </div>
          </td>
        </tr>
      )}
    </>
  )
}
