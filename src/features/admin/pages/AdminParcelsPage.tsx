import { useState } from 'react'
import type { BookingStatus } from '../../../shared/booking/bookingStatus'
import { Alert } from '../../../shared/ui'
import { AdminParcelCard } from '../components/AdminParcelCard'
import { StatusFilter } from '../components/StatusFilter'
import { useAdminParcels } from '../hooks/useAdmin'

const STATUSES: readonly BookingStatus[] = [
  'REQUESTED',
  'QUOTED',
  'CONFIRMED',
  'PICKED_UP',
  'COMPLETED',
  'REJECTED',
  'CANCELLED',
]

export function AdminParcelsPage() {
  // Requests waiting for a quote come first: that is Carlos's daily work.
  const [status, setStatus] = useState<BookingStatus | null>('REQUESTED')
  const parcels = useAdminParcels(status)

  return (
    <div className="flex flex-col gap-4">
      <h1 className="text-xl font-bold">Paquetes</h1>
      <StatusFilter statuses={STATUSES} value={status} onChange={setStatus} />
      {parcels.isPending && <p className="text-slate-600">Cargando paquetes…</p>}
      {parcels.isError && <Alert tone="error">{parcels.error.message}</Alert>}
      {parcels.data?.length === 0 && <p className="text-slate-600">No hay paquetes.</p>}
      {parcels.data?.map((item) => (
        <AdminParcelCard key={item.parcel.id} item={item} />
      ))}
    </div>
  )
}
