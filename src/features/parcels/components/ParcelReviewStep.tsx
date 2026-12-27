import type { ContactChannel } from '../../../shared/booking/types'
import { ContactReview } from '../../../shared/forms/ContactReview'
import { parseAmount } from '../../../shared/forms/fieldRules'
import { formatDayTitle, formatTime } from '../../../shared/format/dates'
import { formatMoney } from '../../../shared/format/money'
import { Alert, Card, ReviewSection } from '../../../shared/ui'
import type { Departure } from '../../catalog'
import { CancellationTerms } from '../../company'
import { useParcelBasePrices } from '../hooks/useParcelBasePrices'
import { PARCEL_SIZE_LABELS, PARCEL_TYPE_LABELS } from '../labels'
import type { ParcelFormValues } from '../schemas'

export interface ParcelReviewStepProps {
  readonly values: ParcelFormValues
  readonly departure: Departure
  readonly photoCount: number
  readonly channels: readonly ContactChannel[]
  readonly onEditDeparture: () => void
  readonly onEditParcel: () => void
  readonly onEditContacts: () => void
}

/** Last step: everything the company will quote. */
export function ParcelReviewStep({
  values,
  departure,
  photoCount,
  channels,
  onEditDeparture,
  onEditParcel,
  onEditContacts,
}: ParcelReviewStepProps) {
  const { requester, size } = values
  const { priceOn } = useParcelBasePrices()
  const basePrice = priceOn(departure, size)
  return (
    <>
      <ReviewSection
        title="Salida"
        onEdit={onEditDeparture}
        items={[
          {
            label: 'Fecha',
            value: `${formatDayTitle(departure.date)}, ${formatTime(departure.departureTime)} h`,
          },
          departure.route !== null && { label: 'Recorrido', value: departure.route },
        ]}
      />
      <ReviewSection
        title="Paquete"
        onEdit={onEditParcel}
        items={[
          { label: 'Pedido', value: PARCEL_TYPE_LABELS[values.type] },
          { label: 'Tamaño', value: PARCEL_SIZE_LABELS[size] },
          { label: 'Contenido', value: values.description },
          values.cashEnvelope && {
            label: 'Sobre con dinero',
            value: formatMoney(parseAmount(values.declaredAmount)),
          },
          photoCount > 0 && { label: 'Fotos', value: photoCount },
        ]}
      />
      <ReviewSection
        title="Origen y destino"
        onEdit={onEditContacts}
        items={[
          {
            label: 'Entrega',
            value: requester === 'SENDER' ? 'Vos' : `${values.senderName}, ${values.senderPhone}`,
          },
          { label: 'Origen', value: values.originAddress },
          {
            label: 'Recibe',
            value:
              requester === 'RECIPIENT'
                ? 'Vos'
                : `${values.recipientName}, ${values.recipientPhone}`,
          },
          { label: 'Destino', value: values.destinationAddress },
        ]}
      />
      <ContactReview customer={values.customer} channels={channels} onEdit={onEditContacts} />
      <Card className="flex flex-col gap-4">
        {basePrice !== null && (
          <p className="flex flex-wrap items-baseline justify-between gap-x-4 text-ink-muted">
            Precio base{' '}
            <strong className="text-xl font-semibold text-ink">{formatMoney(basePrice)}</strong>
          </p>
        )}
        <Alert tone="info">
          Es un pedido de cotización, todavía no una reserva confirmada. La empresa te pasa el
          precio final y vos decidís si lo aceptás.
        </Alert>
        <CancellationTerms date={departure.date} time={departure.departureTime} />
      </Card>
    </>
  )
}
