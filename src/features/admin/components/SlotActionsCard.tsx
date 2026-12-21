import { PackageX, Ban } from 'lucide-react'
import { formatTime } from '../../../shared/format/dates'
import { Alert, Badge, Button, ConfirmButton } from '../../../shared/ui'
import { useCancelSlot, useParcelIntake } from '../hooks/useAdmin'
import type { AgendaSlot } from '../types'
import { AdminCardLayout } from './AdminCardLayout'
import { AffectedBookingsList } from './AffectedBookingsList'

/** One departure of the day with the company's actions on it: stop taking parcels or cancel it. */
export function SlotActionsCard({ item }: { readonly item: AgendaSlot }) {
  const { slot, parcelsClosed, offeringName } = item
  const intake = useParcelIntake(slot.id)
  const cancel = useCancelSlot(slot.id)
  const isCancelled = slot.status === 'CANCELLED'
  const title = `${formatTime(slot.departureTime)} · ${slot.route ?? offeringName}`

  return (
    <AdminCardLayout
      role="region"
      label={title}
      title={title}
      status={
        isCancelled ? (
          <Badge tone="danger">Cancelada</Badge>
        ) : (
          <Badge>{`${slot.bookedSeats} de ${slot.capacity} lugares`}</Badge>
        )
      }
      actions={
        !isCancelled && (
          <>
            {intake.isError && <Alert tone="error">{intake.error.message}</Alert>}
            {cancel.isError && <Alert tone="error">{cancel.error.message}</Alert>}
            <div className="flex flex-col gap-2 sm:flex-row sm:justify-end">
              <Button
                variant="secondary"
                icon={PackageX}
                isLoading={intake.isPending}
                onClick={() => intake.mutate(!parcelsClosed)}
              >
                {parcelsClosed ? 'Volver a recibir paquetes' : 'No recibir más paquetes'}
              </Button>
              <ConfirmButton
                label="Cancelar salida"
                question="¿Seguro que querés cancelar esta salida? Se cancelan todas sus reservas."
                confirmLabel="Sí, cancelar salida"
                variant="danger-ghost"
                icon={Ban}
                isLoading={cancel.isPending}
                onConfirm={() => cancel.mutate(undefined)}
              />
            </div>
          </>
        )
      }
    >
      {!isCancelled && parcelsClosed && (
        <p className="text-sm font-medium text-warning-ink">Esta salida no recibe más paquetes.</p>
      )}
      {cancel.data && (
        <Alert tone="warning" title="Salida cancelada. Avisales a estos clientes:">
          <AffectedBookingsList bookings={cancel.data.affectedBookings} />
        </Alert>
      )}
    </AdminCardLayout>
  )
}
