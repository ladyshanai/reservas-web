import { Alert } from '../../../shared/ui'
import { useMyParcels } from '../hooks/useParcels'
import { ParcelCard } from './ParcelCard'

/** Parcel requests of the customer, with quote, photos and actions. */
export function MyParcelsSection() {
  const parcels = useMyParcels()

  if (parcels.isError) {
    return <Alert tone="error">{parcels.error.message}</Alert>
  }
  if (!parcels.data || parcels.data.length === 0) {
    return null
  }
  return (
    <section aria-labelledby="my-parcels-title" className="flex flex-col gap-3">
      <h2 id="my-parcels-title" className="text-lg font-bold">
        Paquetes
      </h2>
      {parcels.data.map((parcel) => (
        <ParcelCard key={parcel.id} parcel={parcel} />
      ))}
    </section>
  )
}
