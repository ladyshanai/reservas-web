import { useState } from 'react'
import type { BookingStatus } from '../../../shared/booking/bookingStatus'
import { Alert } from '../../../shared/ui'
import { AdminExclusiveTripCard } from '../components/AdminExclusiveTripCard'
import { StatusFilter } from '../components/StatusFilter'
import { useAdminExclusiveTrips } from '../hooks/useAdmin'

const STATUSES: readonly BookingStatus[] = [
  'REQUESTED',
  'QUOTED',
  'CONFIRMED',
  'COMPLETED',
  'REJECTED',
  'CANCELLED',
]

export function AdminExclusiveTripsPage() {
  const [status, setStatus] = useState<BookingStatus | null>('REQUESTED')
  const trips = useAdminExclusiveTrips(status)

  return (
    <div className="flex flex-col gap-4">
      <h1 className="text-xl font-bold">Viajes exclusivos</h1>
      <StatusFilter statuses={STATUSES} value={status} onChange={setStatus} />
      {trips.isPending && <p className="text-slate-600">Cargando viajes…</p>}
      {trips.isError && <Alert tone="error">{trips.error.message}</Alert>}
      {trips.data?.length === 0 && <p className="text-slate-600">No hay viajes exclusivos.</p>}
      {trips.data?.map((item) => (
        <AdminExclusiveTripCard key={item.trip.id} item={item} />
      ))}
    </div>
  )
}
