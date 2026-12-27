import { PackageX, Ban } from 'lucide-react'
import { formatTime } from '../../../shared/format/dates'
import { Alert, Badge, Button, ConfirmButton } from '../../../shared/ui'
import { useIsAdmin } from '../../auth'
import { useCancelSlot, useParcelIntake } from '../hooks/useAdmin'
import { useTakesParcels } from '../hooks/useAdminOfferings'
import type { AgendaSlot } from '../types'
import { AdminCardLayout } from './AdminCardLayout'
import { AffectedBookingsList } from './AffectedBookingsList'
import { OccupancyBar } from './OccupancyBar'

/** One departure of the day with the company's actions on it: stop taking parcels, or cancel it (administrators). */
export function SlotActionsCard({ item }: { readonly item: AgendaSlot }) {
  const { slot, parcelsClosed, offeringCode, offeringName } = item
  const intake = useParcelIntake(slot.id)
  const cancel = useCancelSlot(slot.id)
  const takesParcels = useTakesParcels(offeringCode)
  const isAdmin = useIsAdmin()
  const isCancelled = slot.status === 'CANCELLED'
  const title = `${formatTime(slot.departureTime)} · ${slot.route ?? offeringName}`

  return (
    <AdminCardLayout
      role="region"
      label={title}
      title={title}
      status={isCancelled ? <Badge tone="danger">Cancelada</Badge> : <OccupancyBar slot={slot} />}
      actions={
        !isCancelled && (
          <>
            {intake.isError && <Alert tone="error">{intake.error.message}</Alert>}
            {cancel.isError && <Alert tone="error">{cancel.error.message}</Alert>}
            <div className="flex flex-col gap-2 sm:flex-row sm:justify-end">
              {takesParcels && (
                <Button
                  variant="secondary"
                  icon={PackageX}
                  isLoading={intake.isPending}
                  onClick={() => intake.mutate(!parcelsClosed)}
                >
                  {parcelsClosed ? 'Volver a recibir paquetes' : 'No recibir más paquetes'}
                </Button>
              )}
              {isAdmin && (
                <ConfirmButton
                  label="Cancelar salida"
                  question="¿Seguro que querés cancelar esta salida? Se cancelan todas sus reservas."
                  confirmLabel="Sí, cancelar salida"
                  variant="danger-ghost"
                  icon={Ban}
                  isLoading={cancel.isPending}
                  onConfirm={() => cancel.mutate(undefined)}
                />
              )}
            </div>
          </>
        )
      }
    >
      {!isCancelled && takesParcels && parcelsClosed && (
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
