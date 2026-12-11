import { Alert } from '../../../shared/ui'
import { useMyExclusiveTrips } from '../hooks/useExclusiveTrips'
import { ExclusiveTripCard } from './ExclusiveTripCard'

/** Exclusive trip requests of the customer, with quote and actions. */
export function MyExclusiveTripsSection() {
  const trips = useMyExclusiveTrips()

  if (trips.isError) {
    return <Alert tone="error">{trips.error.message}</Alert>
  }
  if (!trips.data || trips.data.length === 0) {
    return null
  }
  return (
    <section aria-labelledby="my-exclusive-trips-title" className="flex flex-col gap-3">
      <h2 id="my-exclusive-trips-title" className="text-lg font-bold">
        Viajes exclusivos
      </h2>
      {trips.data.map((trip) => (
        <ExclusiveTripCard key={trip.id} trip={trip} />
      ))}
    </section>
  )
}
