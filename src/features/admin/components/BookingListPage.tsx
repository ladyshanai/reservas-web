import { SearchX, type LucideIcon } from 'lucide-react'
import type { ReactNode } from 'react'
import type { BookingStatus } from '../../../shared/booking/bookingStatus'
import {
  Alert,
  Button,
  Card,
  EmptyState,
  PageHeader,
  SearchField,
  Spinner,
} from '../../../shared/ui'
import { totalCount, type BookingResults } from '../bookingResults'
import type { BookingFilters } from '../hooks/useBookingFilters'
import { StatusTabs } from './StatusTabs'

export interface BookingListPageProps<T> {
  readonly title: string
  readonly description: string
  readonly icon: LucideIcon
  readonly loadingLabel: string
  readonly emptyTitle: string
  readonly statuses: readonly BookingStatus[]
  readonly filters: BookingFilters
  /** What the filters found; undefined while loading or after an error. */
  readonly results: BookingResults<T> | undefined
  readonly error: Error | null
  /** The results are the previous ones while the new ones arrive. */
  readonly isUpdating?: boolean
  /** Draws the bookings (never an empty list). */
  readonly children: (items: readonly T[]) => ReactNode
}

/** A section that lists bookings: search, one tab per status and what to say when nothing is left. */
export function BookingListPage<T>({
  title,
  description,
  icon,
  loadingLabel,
  emptyTitle,
  statuses,
  filters: { status, setStatus, search, setSearch },
  results,
  error,
  isUpdating = false,
  children,
}: BookingListPageProps<T>) {
  const isSearching = search.trim() !== ''
  const isInOtherStatuses = results !== undefined && totalCount(results.countByStatus) > 0

  return (
    <div className="flex flex-col gap-4">
      <PageHeader
        isCompact
        title={title}
        description={description}
        actions={
          <div className="w-full sm:w-72">
            <SearchField
              label="Buscar"
              placeholder="Cliente, teléfono o código"
              maxLength={120}
              value={search}
              onChange={setSearch}
            />
          </div>
        }
      />
      <StatusTabs
        statuses={statuses}
        counts={results?.countByStatus}
        value={status}
        onChange={setStatus}
      />
      <p role="status" className="sr-only">
        {isSearching && results && !isUpdating && `Resultados en esta pestaña: ${results.total}`}
      </p>
      {!results && !error && <Spinner label={loadingLabel} />}
      {error && <Alert tone="error">{error.message}</Alert>}
      <div
        aria-busy={isUpdating}
        className={isUpdating ? 'opacity-60 transition-opacity' : undefined}
      >
        {results?.total === 0 && (
          <Card>
            {isSearching ? (
              <EmptyState
                isCompact
                icon={SearchX}
                title="No hay resultados."
                description={
                  isInOtherStatuses
                    ? 'Hay coincidencias en otros estados.'
                    : 'Revisá el nombre, el teléfono o el código.'
                }
                action={
                  isInOtherStatuses && (
                    <Button variant="secondary" onClick={() => setStatus(null)}>
                      Ver en todos
                    </Button>
                  )
                }
              />
            ) : (
              <EmptyState
                isCompact
                icon={icon}
                title={emptyTitle}
                description={status === null ? undefined : 'Probá con otro estado.'}
              />
            )}
          </Card>
        )}
        {results && results.items.length > 0 && children(results.items)}
      </div>
    </div>
  )
}
