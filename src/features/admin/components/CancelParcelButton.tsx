import { Alert, ConfirmButton } from '../../../shared/ui'
import type { Parcel } from '../../parcels'
import { useChangeParcelStatus } from '../hooks/useAdmin'
import { isCancellable } from '../parcelSteps'

/** Cancels an accepted parcel; nothing once it was picked up. */
export function CancelParcelButton({ parcel }: { readonly parcel: Parcel }) {
  const changeStatus = useChangeParcelStatus(parcel.id)
  if (!isCancellable(parcel.status)) return null

  return (
    <div className="flex flex-col gap-2 sm:items-start">
      {changeStatus.isError && <Alert tone="error">{changeStatus.error.message}</Alert>}
      <ConfirmButton
        label="Cancelar envío"
        question="¿Cancelar este envío? No se puede deshacer. Avisale al cliente: no le llega ningún mensaje. Si ya te pagó, arreglá la devolución."
        confirmLabel="Sí, cancelar"
        variant="danger-ghost"
        isLoading={changeStatus.isPending}
        onConfirm={() => changeStatus.mutate('CANCELLED')}
      />
    </div>
  )
}
