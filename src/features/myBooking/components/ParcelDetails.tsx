import { Banknote, CalendarDays, Camera, FileText, Route, User, Wallet } from 'lucide-react'
import { formatTime, formatWeekdayDate } from '../../../shared/format/dates'
import { formatMoney } from '../../../shared/format/money'
import { Alert, Card, DetailList } from '../../../shared/ui'
import { PARCEL_SIZE_LABELS, PARCEL_TYPE_LABELS, type CustomerParcel } from '../../parcels'
import { useChangeBookingStatus } from '../hooks/useMyBooking'
import type { CustomerBooking } from '../types'
import { BookingHeader } from './BookingHeader'
import { CancelBooking } from './CancelBooking'
import { ParcelProgress } from './ParcelProgress'
import { PhotoUploader } from './PhotoUploader'
import { QuoteDecision } from './QuoteDecision'

export interface ParcelDetailsProps {
  readonly found: CustomerBooking
  readonly parcel: CustomerParcel
}

export function ParcelDetails({ found, parcel }: ParcelDetailsProps) {
  const { booking } = found
  const decide = useChangeBookingStatus(booking.code)
  const title = `${PARCEL_TYPE_LABELS[parcel.type]} de paquete (${PARCEL_SIZE_LABELS[parcel.size]})`
  const photoCount = parcel.photoCount

  return (
    <Card padding="lg">
      <article aria-label={title} className="flex flex-col gap-4">
        <BookingHeader title={title} booking={booking} />
        {parcel.status === 'QUOTED' && parcel.quotedPrice !== null && (
          <QuoteDecision
            price={parcel.quotedPrice}
            onDecide={decide.mutate}
            isPending={decide.isPending}
          />
        )}
        <DetailList
          items={[
            {
              icon: CalendarDays,
              label: 'Fecha',
              value: `${formatWeekdayDate(parcel.date)}, ${formatTime(parcel.departureTime)}`,
            },
            { icon: Route, label: 'Salida', value: parcel.route },
            { icon: FileText, label: 'Contenido', value: parcel.description },
            {
              icon: User,
              label: 'Recibe',
              value: `Recibe ${parcel.recipientName} (${parcel.recipientPhone})`,
            },
            parcel.cashEnvelope &&
              parcel.declaredAmount !== null && {
                icon: Banknote,
                label: 'Sobre',
                value: `Sobre con dinero: ${formatMoney(parcel.declaredAmount)}`,
              },
            parcel.quotedPrice !== null &&
              parcel.status !== 'QUOTED' && {
                icon: Wallet,
                label: 'Precio',
                value: `Precio: ${formatMoney(parcel.quotedPrice)}`,
              },
            photoCount > 0 && {
              icon: Camera,
              label: 'Fotos',
              value: photoCount === 1 ? '1 foto cargada.' : `${photoCount} fotos cargadas.`,
            },
          ]}
        />
        {parcel.status === 'REQUESTED' && (
          <Alert tone="info">Esperando la cotización de la empresa.</Alert>
        )}

        {parcel.status === 'REQUESTED' && (
          <PhotoUploader code={booking.code} currentCount={photoCount} />
        )}

        <ParcelProgress status={parcel.status} />
        <CancelBooking
          found={found}
          label="Cancelar envío"
          question="¿Seguro que querés cancelar este envío?"
          changeStatus={decide}
        />
      </article>
    </Card>
  )
}
