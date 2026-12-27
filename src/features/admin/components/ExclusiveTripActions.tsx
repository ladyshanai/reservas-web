import { Alert, Button, ConfirmButton } from '../../../shared/ui'
import { useIsAdmin } from '../../auth'
import type { ExclusiveTrip } from '../../exclusiveTrips'
import { useChangeExclusiveTripStatus } from '../hooks/useAdmin'
import { refundNote } from '../refundNote'
import { isOldRequest } from '../tripSteps'
import type { BookingPayment } from '../types'

/** What the company can do with a trip: the main action at the right, the destructive one apart. */
export function ExclusiveTripActions({
  trip,
  payment,
}: {
  readonly trip: ExclusiveTrip
  readonly payment: BookingPayment | null
}) {
  const changeStatus = useChangeExclusiveTripStatus(trip.id)
  const isAdmin = useIsAdmin()

  return (
    <>
      {changeStatus.isError && <Alert tone="error">{changeStatus.error.message}</Alert>}
      {isOldRequest(trip.status) ? (
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm text-ink-muted">Pedido anterior a los precios fijos.</p>
          <ConfirmButton
            label="Rechazar pedido"
            question="¿Rechazar este pedido? No se puede deshacer."
            confirmLabel="Sí, rechazar"
            variant="danger-ghost"
            isLoading={changeStatus.isPending}
            onConfirm={() => changeStatus.mutate('REJECTED')}
          />
        </div>
      ) : (
        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:items-start sm:justify-between">
          <ConfirmButton
            label="Cancelar viaje"
            question={`¿Cancelar este viaje? No se puede deshacer. El día queda libre para otra reserva. Avisale al cliente: no le llega ningún mensaje. ${refundNote(payment, isAdmin)}`}
            confirmLabel="Sí, cancelar"
            variant="danger-ghost"
            isLoading={changeStatus.isPending}
            onConfirm={() => changeStatus.mutate('CANCELLED')}
          />
          <Button
            className="whitespace-nowrap"
            isLoading={changeStatus.isPending}
            onClick={() => changeStatus.mutate('COMPLETED')}
          >
            Marcar completado
          </Button>
        </div>
      )}
    </>
  )
}
