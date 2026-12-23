import { Alert, Button } from '../../../shared/ui'
import type { Parcel } from '../../parcels'
import { useChangeParcelStatus } from '../hooks/useAdmin'
import { nextParcelStep } from '../parcelSteps'

/** Moves an accepted parcel forward (picked up, delivered); nothing when there is no next step. */
export function ParcelStepButton({ parcel }: { readonly parcel: Parcel }) {
  const changeStatus = useChangeParcelStatus(parcel.id)
  const step = nextParcelStep(parcel.status)
  if (!step) return null

  return (
    <div className="flex flex-col gap-2 sm:items-end">
      {changeStatus.isError && <Alert tone="error">{changeStatus.error.message}</Alert>}
      <Button
        className="whitespace-nowrap"
        isLoading={changeStatus.isPending}
        onClick={() => changeStatus.mutate(step.status)}
      >
        {step.label}
      </Button>
    </div>
  )
}
