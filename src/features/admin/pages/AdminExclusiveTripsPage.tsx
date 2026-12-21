import { useState } from 'react'
import type { BookingStatus } from '../../../shared/booking/bookingStatus'
import { Car } from 'lucide-react'
import { Alert, Card, EmptyState, PageHeader, Spinner } from '../../../shared/ui'
import { AdminExclusiveTripCard } from '../components/AdminExclusiveTripCard'
import { StatusFilter } from '../components/StatusFilter'
import { useAdminExclusiveTrips } from '../hooks/useAdmin'

const STATUSES: readonly BookingStatus[] = [
  'PENDING_PAYMENT',
  'CONFIRMED',
  'COMPLETED',
  'CANCELLED',
  'EXPIRED',
]

export function AdminExclusiveTripsPage() {
  const [status, setStatus] = useState<BookingStatus | null>('CONFIRMED')
  const trips = useAdminExclusiveTrips(status)

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Viajes exclusivos"
        description="Viajes contratados solo para un cliente."
        actions={<StatusFilter statuses={STATUSES} value={status} onChange={setStatus} />}
      />
      {trips.isPending && <Spinner label="Cargando viajes…" />}
      {trips.isError && <Alert tone="error">{trips.error.message}</Alert>}
      {trips.data?.length === 0 && (
        <Card>
          <EmptyState
            icon={Car}
            title="No hay viajes exclusivos."
            description="Probá con otro estado en el filtro."
          />
        </Card>
      )}
      {trips.data && trips.data.length > 0 && (
        <div className="grid items-start gap-4 lg:grid-cols-2">
          {trips.data.map((item) => (
            <AdminExclusiveTripCard key={item.trip.id} item={item} />
          ))}
        </div>
      )}
    </div>
  )
}
