import { Alert, Button, ConfirmButton } from '../../../shared/ui'
import type { ExclusiveTrip } from '../../exclusiveTrips'
import { useChangeExclusiveTripStatus } from '../hooks/useAdmin'
import { isOldRequest } from '../tripSteps'

/** What the company can do with a trip: the main action at the right, the destructive one apart. */
export function ExclusiveTripActions({ trip }: { readonly trip: ExclusiveTrip }) {
  const changeStatus = useChangeExclusiveTripStatus(trip.id)

  return (
    <>
      {changeStatus.isError && <Alert tone="error">{changeStatus.error.message}</Alert>}
      {isOldRequest(trip.status) ? (
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm text-ink-muted">Pedido anterior a los precios fijos.</p>
          <ConfirmButton
            label="Rechazar pedido"
            question="¿Seguro que querés rechazar este pedido?"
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
            question="¿Seguro que querés cancelar este viaje? Avisale al cliente."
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
