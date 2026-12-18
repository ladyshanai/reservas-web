import { BOOKING_STATUS_LABELS } from '../../../shared/booking/bookingStatus'
import { formatTime } from '../../../shared/format/dates'
import { Alert, Button, Card, ConfirmButton } from '../../../shared/ui'
import { useCancelSlot, useParcelIntake } from '../hooks/useAdmin'
import type { AgendaSlot } from '../types'
import { AdminParcelCard } from './AdminParcelCard'
import { AffectedBookingsList } from './AffectedBookingsList'
import { BookingCode } from './BookingCode'
import { CustomerContact } from './CustomerContact'

/** One departure of the day: passengers, parcels and the company's actions on it. */
export function AgendaSlotCard({ item }: { readonly item: AgendaSlot }) {
  const { slot, passengers, parcels, parcelsClosed, offeringName } = item
  const intake = useParcelIntake(slot.id)
  const cancel = useCancelSlot(slot.id)
  const isCancelled = slot.status === 'CANCELLED'
  const title = `${formatTime(slot.departureTime)} · ${slot.route ?? offeringName}`

  return (
    <Card>
      <section aria-label={title} className="flex flex-col gap-3">
        <div className="flex items-start justify-between gap-2">
          <h2 className="text-lg font-bold">{title}</h2>
          <span className="shrink-0 rounded-full bg-slate-100 px-2 py-0.5 text-sm">
            {isCancelled ? 'Cancelada' : `${slot.bookedSeats} de ${slot.capacity} lugares`}
          </span>
        </div>

        <div className="flex flex-col gap-2">
          <h3 className="font-semibold">Pasajeros</h3>
          {passengers.length === 0 && <p className="text-slate-600">Sin pasajeros.</p>}
          <ul className="flex flex-col gap-2">
            {passengers.map((passenger) => (
              <li key={passenger.bookingId} className="rounded-lg border border-slate-200 p-2">
                <CustomerContact customer={passenger.customer} label="Pasajero" />
                <BookingCode code={passenger.bookingCode} />
                <p className="text-slate-600">
                  {passenger.seats === 1 ? '1 lugar' : `${passenger.seats} lugares`} ·{' '}
                  {BOOKING_STATUS_LABELS[passenger.status]}
                </p>
                <p className="text-slate-600">
                  {passenger.originAddress} → {passenger.destinationAddress}
                  {passenger.flightCode && ` · Vuelo ${passenger.flightCode}`}
                </p>
              </li>
            ))}
          </ul>
        </div>

        <div className="flex flex-col gap-2">
          <h3 className="font-semibold">Paquetes</h3>
          {parcels.length === 0 && <p className="text-slate-600">Sin paquetes.</p>}
          {parcels.map((parcel) => (
            <AdminParcelCard key={parcel.parcel.id} item={parcel} />
          ))}
        </div>

        {!isCancelled && (
          <div className="flex flex-col gap-2 border-t border-slate-200 pt-3">
            {intake.isError && <Alert tone="error">{intake.error.message}</Alert>}
            {parcelsClosed && <p className="font-medium">Esta salida no recibe más paquetes.</p>}
            <Button
              variant="secondary"
              isLoading={intake.isPending}
              onClick={() => intake.mutate(!parcelsClosed)}
            >
              {parcelsClosed ? 'Volver a recibir paquetes' : 'No recibir más paquetes'}
            </Button>
            {cancel.isError && <Alert tone="error">{cancel.error.message}</Alert>}
            <ConfirmButton
              label="Cancelar salida"
              question="¿Seguro que querés cancelar esta salida? Se cancelan todas sus reservas."
              confirmLabel="Sí, cancelar salida"
              isLoading={cancel.isPending}
              onConfirm={() => cancel.mutate(undefined)}
            />
          </div>
        )}

        {cancel.data && (
          <Alert tone="info">
            <p className="font-semibold">Salida cancelada. Avisales a estos clientes:</p>
            <AffectedBookingsList bookings={cancel.data.affectedBookings} />
          </Alert>
        )}
      </section>
    </Card>
  )
}
