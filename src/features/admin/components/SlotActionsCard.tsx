import { formatTime } from '../../../shared/format/dates'
import { Alert, Button, Card, ConfirmButton } from '../../../shared/ui'
import { useCancelSlot, useParcelIntake } from '../hooks/useAdmin'
import type { AgendaSlot } from '../types'
import { AffectedBookingsList } from './AffectedBookingsList'

/** One departure of the day with the company's actions on it: stop taking parcels or cancel it. */
export function SlotActionsCard({ item }: { readonly item: AgendaSlot }) {
  const { slot, parcelsClosed, offeringName } = item
  const intake = useParcelIntake(slot.id)
  const cancel = useCancelSlot(slot.id)
  const isCancelled = slot.status === 'CANCELLED'
  const title = `${formatTime(slot.departureTime)} · ${slot.route ?? offeringName}`

  return (
    <Card>
      <section aria-label={title} className="flex flex-col gap-3">
        <div className="flex items-start justify-between gap-2">
          <h3 className="text-lg font-bold">{title}</h3>
          <span className="shrink-0 rounded-full bg-slate-100 px-2 py-0.5 text-sm">
            {isCancelled ? 'Cancelada' : `${slot.bookedSeats} de ${slot.capacity} lugares`}
          </span>
        </div>

        {!isCancelled && (
          <div className="flex flex-col gap-2">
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
