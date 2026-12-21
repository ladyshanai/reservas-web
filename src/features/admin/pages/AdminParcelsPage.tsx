import { useState } from 'react'
import type { BookingStatus } from '../../../shared/booking/bookingStatus'
import { Package } from 'lucide-react'
import { Alert, Card, EmptyState, PageHeader, Spinner } from '../../../shared/ui'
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
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Paquetes"
        description="Pedidos de envío: cotizalos, marcá cuándo los retirás y cuándo los entregás."
        actions={<StatusFilter statuses={STATUSES} value={status} onChange={setStatus} />}
      />
      {parcels.isPending && <Spinner label="Cargando paquetes…" />}
      {parcels.isError && <Alert tone="error">{parcels.error.message}</Alert>}
      {parcels.data?.length === 0 && (
        <Card>
          <EmptyState
            icon={Package}
            title="No hay paquetes."
            description="Probá con otro estado en el filtro."
          />
        </Card>
      )}
      {parcels.data && parcels.data.length > 0 && (
        <div className="grid items-start gap-4 lg:grid-cols-2">
          {parcels.data.map((item) => (
            <AdminParcelCard key={item.parcel.id} item={item} />
          ))}
        </div>
      )}
    </div>
  )
}
