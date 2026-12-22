import type { Parcel } from '../../parcels'
import { CustomerContact } from './CustomerContact'

/** Who hands the parcel over and who receives it. */
export function ParcelContacts({ parcel }: { readonly parcel: Parcel }) {
  return (
    <div className="flex flex-col gap-1">
      <CustomerContact
        label="Entrega"
        customer={{ name: parcel.senderName, phone: parcel.senderPhone }}
      />
      <CustomerContact
        label="Recibe"
        customer={{ name: parcel.recipientName, phone: parcel.recipientPhone }}
      />
    </div>
  )
}
