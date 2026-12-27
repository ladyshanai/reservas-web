import { CalendarClock, Package } from 'lucide-react'
import { useState } from 'react'
import type { BookingStatus } from '../../../shared/booking/bookingStatus'
import { useDebouncedValue } from '../../../shared/hooks/useDebouncedValue'
import { useMediaQuery } from '../../../shared/hooks/useMediaQuery'
import { Button, Pagination } from '../../../shared/ui'
import { AdminParcelCard } from '../components/AdminParcelCard'
import { BookingListPage } from '../components/BookingListPage'
import { ParcelDeparturesDialog } from '../components/ParcelDeparturesDialog'
import { ParcelTable } from '../components/ParcelTable'
import { useParcelSearch } from '../hooks/useAdmin'
import { useHasParcelDepartures } from '../hooks/useAdminOfferings'
import { useBookingFilters } from '../hooks/useBookingFilters'
import { useDateRangeFilter } from '../hooks/useDateRangeFilter'
import { PARCEL_STATUS_LABELS } from '../statusLabels'

const STATUSES: readonly BookingStatus[] = [
  'REQUESTED',
  'QUOTED',
  'CONFIRMED',
  'PICKED_UP',
  'COMPLETED',
  'REJECTED',
  'CANCELLED',
]
/** Tailwind's xl: below it the table does not fit next to the sidebar. */
const TABLE_QUERY = '(min-width: 80rem)'
const PAGE_SIZE = 20
const SEARCH_DELAY_MS = 300

export function AdminParcelsPage() {
  const hasTable = useMediaQuery(TABLE_QUERY)
  // Requests waiting for a quote come first: that is Carlos's daily work.
  const filters = useBookingFilters(STATUSES, 'REQUESTED')
  const dates = useDateRangeFilter()
  // The ones that travel with another service are managed in its section.
  const hasDepartures = useHasParcelDepartures()
  const [isDeparturesOpen, setDeparturesOpen] = useState(false)
  const parcels = useParcelSearch({
    text: useDebouncedValue(filters.search.trim(), SEARCH_DELAY_MS),
    status: filters.status,
    from: dates.applied.from,
    to: dates.applied.to,
    page: filters.page,
    size: PAGE_SIZE,
  })
  const showPage = (page: number) => {
    filters.setPage(page)
    document.documentElement.scrollTop = 0
  }

  return (
    <>
      <BookingListPage
        title="Paquetes"
        description="Pedidos de envío: cotizalos, marcá cuándo los retirás y cuándo los entregás."
        icon={Package}
        itemsName="paquetes"
        emptyHint="Cuando un cliente pida un envío, lo vas a ver acá."
        statusLabels={PARCEL_STATUS_LABELS}
        actions={
          hasDepartures && (
            <Button
              variant="secondary"
              icon={CalendarClock}
              onClick={() => setDeparturesOpen(true)}
            >
              Salidas del día
            </Button>
          )
        }
        dates={dates}
        statuses={STATUSES}
        filters={filters}
        results={parcels.data}
        error={parcels.error}
        isUpdating={parcels.isPlaceholderData}
      >
        {(items) => (
          <div className="flex flex-col gap-4">
            {hasTable ? (
              <ParcelTable items={items} />
            ) : (
              <div className="grid items-start gap-4 lg:grid-cols-2">
                {items.map((item) => (
                  <AdminParcelCard key={item.parcel.id} item={item} />
                ))}
              </div>
            )}
            {parcels.data && (
              <Pagination
                page={parcels.data.page}
                pageSize={parcels.data.size}
                total={parcels.data.total}
                onChange={showPage}
              />
            )}
          </div>
        )}
      </BookingListPage>
      <ParcelDeparturesDialog isOpen={isDeparturesOpen} onClose={() => setDeparturesOpen(false)} />
    </>
  )
}
