import { Car } from 'lucide-react'
import type { BookingStatus } from '../../../shared/booking/bookingStatus'
import { filterBookings } from '../bookingResults'
import { AdminExclusiveTripCard } from '../components/AdminExclusiveTripCard'
import { BookingListPage } from '../components/BookingListPage'
import { useAdminExclusiveTrips } from '../hooks/useAdmin'
import { useBookingFilters } from '../hooks/useBookingFilters'
import type { AdminExclusiveTrip } from '../types'

const STATUSES: readonly BookingStatus[] = [
  'PENDING_PAYMENT',
  'CONFIRMED',
  'COMPLETED',
  'CANCELLED',
  'EXPIRED',
]
/** From when trips were quoted, before fixed prices. */
const OLD_STATUSES: readonly BookingStatus[] = ['REQUESTED', 'QUOTED', 'REJECTED']

const bookingOf = ({ customer, trip }: AdminExclusiveTrip) => ({ ...trip, customer })

export function AdminExclusiveTripsPage() {
  const trips = useAdminExclusiveTrips()
  const filters = useBookingFilters([...STATUSES, ...OLD_STATUSES], 'CONFIRMED')
  // Their tab shows up when there is one, even if the search leaves it out.
  const shownOldStatuses = OLD_STATUSES.filter(
    (old) => old === filters.status || trips.data?.some(({ trip }) => trip.status === old),
  )

  return (
    <BookingListPage
      title="Viajes exclusivos"
      description="Viajes contratados solo para un cliente."
      icon={Car}
      loadingLabel="Cargando viajes…"
      emptyTitle="No hay viajes exclusivos."
      statuses={[...STATUSES, ...shownOldStatuses]}
      filters={filters}
      results={trips.data && filterBookings(trips.data, bookingOf, filters)}
      error={trips.error}
    >
      {(items) => (
        <div className="grid items-start gap-4 lg:grid-cols-2 2xl:grid-cols-3">
          {items.map((item) => (
            <AdminExclusiveTripCard key={item.trip.id} item={item} />
          ))}
        </div>
      )}
    </BookingListPage>
  )
}
