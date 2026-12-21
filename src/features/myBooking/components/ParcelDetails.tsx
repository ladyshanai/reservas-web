import { Banknote, CalendarDays, Camera, FileText, Route, User, Wallet } from 'lucide-react'
import { QuoteDecision } from '../../../shared/booking/QuoteDecision'
import type { BookingAccess, BookingSummary } from '../../../shared/booking/types'
import { formatTime, formatWeekdayDate } from '../../../shared/format/dates'
import { formatMoney } from '../../../shared/format/money'
import { Alert, Card, DetailList } from '../../../shared/ui'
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
    <Card padding="lg">
      <article aria-label={title} className="flex flex-col gap-4">
        <BookingHeader title={title} booking={booking} />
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
            parcel.quotedPrice !== null && {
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
