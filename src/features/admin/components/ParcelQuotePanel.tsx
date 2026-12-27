import { Alert, ConfirmButton } from '../../../shared/ui'
import type { Parcel } from '../../parcels'
import { useChangeParcelStatus } from '../hooks/useAdmin'
import { useParcelBasePrice } from '../hooks/useParcelBasePrice'
import { ParcelQuoteForm } from './ParcelQuoteForm'

export interface ParcelQuotePanelProps {
  readonly parcel: Parcel
  /** Puts the cursor in the price, when the panel opens because Carlos chose to quote. */
  readonly focusesPrice?: boolean
}

/** Quote the request (or correct its price), or reject it. */
export function ParcelQuotePanel({ parcel, focusesPrice }: ParcelQuotePanelProps) {
  const changeStatus = useChangeParcelStatus(parcel.id)
  const basePrice = useParcelBasePrice(parcel)

  return (
    <div className="flex flex-col gap-3">
      {changeStatus.isError && <Alert tone="error">{changeStatus.error.message}</Alert>}
      <ParcelQuoteForm
        key={basePrice}
        parcelId={parcel.id}
        currentPrice={parcel.quotedPrice}
        basePrice={basePrice}
        focusesPrice={focusesPrice}
      />
      <div className="flex sm:justify-end">
        <ConfirmButton
          label="Rechazar pedido"
          question="¿Rechazar este pedido? No se puede deshacer: el cliente tendría que pedirlo de nuevo."
          confirmLabel="Sí, rechazar"
          variant="danger-ghost"
          isLoading={changeStatus.isPending}
          onConfirm={() => changeStatus.mutate('REJECTED')}
        />
      </div>
    </div>
  )
}
