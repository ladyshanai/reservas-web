import { FilterX, SearchX, type LucideIcon } from 'lucide-react'
import type { ReactNode } from 'react'
import type { BookingStatus } from '../../../shared/booking/bookingStatus'
import {
  Alert,
  Button,
  Card,
  DateField,
  EmptyState,
  PageHeader,
  SearchField,
  Spinner,
} from '../../../shared/ui'
import { classNames } from '../../../shared/ui/classNames'
import { totalCount, type BookingResults } from '../bookingResults'
import type { BookingFilters } from '../hooks/useBookingFilters'
import type { DateRangeFilter } from '../hooks/useDateRangeFilter'
import type { StatusLabels } from '../statusLabels'
import { StatusTabs } from './StatusTabs'

export interface BookingListPageProps<T> {
  readonly title: string
  readonly description: string
  readonly icon: LucideIcon
  /** What is listed, in plural: "paquetes". */
  readonly itemsName: string
  /** Said when there is none at all, in any status. */
  readonly emptyHint: string
  readonly statuses: readonly BookingStatus[]
  readonly statusLabels: StatusLabels
  readonly filters: BookingFilters
  /** Buttons next to the title, on the lists that are filtered below it. */
  readonly actions?: ReactNode
  /** Only on the lists that can be filtered by date. */
  readonly dates?: DateRangeFilter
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
  itemsName,
  emptyHint,
  statuses,
  statusLabels,
  filters: { status, setStatus, search, setSearch },
  actions,
  dates,
  results,
  error,
  isUpdating = false,
  children,
}: BookingListPageProps<T>) {
  const isFiltering = search.trim() !== '' || dates?.isActive === true
  const isInOtherStatuses = results !== undefined && totalCount(results.countByStatus) > 0
  const clearFilters = () => {
    setSearch('')
    dates?.clear()
  }
  const searchField = (
    <SearchField
      label="Buscar"
      placeholder="Cliente, teléfono o código"
      maxLength={120}
      value={search}
      onChange={setSearch}
    />
  )

  return (
    <div className="flex flex-col gap-4">
      <PageHeader
        isCompact
        title={title}
        description={description}
        actions={dates ? actions : <div className="w-full sm:w-72">{searchField}</div>}
      />
      {dates && (
        <div
          role="group"
          aria-label="Filtros"
          className={classNames(
            'grid grid-cols-2 items-start gap-x-2 gap-y-3 sm:gap-x-3',
            isFiltering
              ? 'md:grid-cols-[minmax(0,1fr)_11rem_11rem_auto]'
              : 'md:grid-cols-[minmax(0,1fr)_11rem_11rem]',
          )}
        >
          <div className="col-span-2 md:col-span-1">{searchField}</div>
          <DateField label="Desde" value={dates.from} onChange={dates.setFrom} />
          <DateField
            label="Hasta"
            value={dates.to}
            min={dates.from || undefined}
            error={dates.error}
            onChange={dates.setTo}
          />
          {isFiltering && (
            <Button
              variant="ghost"
              icon={FilterX}
              className="col-span-2 md:col-span-1 md:mt-6.5"
              onClick={clearFilters}
            >
              Limpiar filtros
            </Button>
          )}
        </div>
      )}
      <StatusTabs
        statuses={statuses}
        labels={statusLabels.many}
        counts={results?.countByStatus}
        value={status}
        onChange={setStatus}
      />
      <p role="status" className="sr-only">
        {isFiltering && results && !isUpdating && `Resultados en esta pestaña: ${results.total}`}
      </p>
      {!results && !error && <Spinner label={`Cargando ${itemsName}…`} />}
      {error && <Alert tone="error">{error.message}</Alert>}
      <div
        aria-busy={isUpdating}
        className={isUpdating ? 'opacity-60 transition-opacity' : undefined}
      >
        {results?.total === 0 && (
          <Card>
            {isFiltering ? (
              <EmptyState
                isCompact
                icon={SearchX}
                title="Ningún resultado con estos filtros."
                description={
                  isInOtherStatuses
                    ? 'Hay coincidencias en otros estados.'
                    : 'Revisá lo que buscaste o limpiá los filtros.'
                }
                action={
                  isInOtherStatuses ? (
                    <Button variant="secondary" onClick={() => setStatus(null)}>
                      Ver en todos
                    </Button>
                  ) : (
                    <Button variant="secondary" onClick={clearFilters}>
                      Limpiar filtros
                    </Button>
                  )
                }
              />
            ) : isInOtherStatuses && status !== null ? (
              <EmptyState
                isCompact
                icon={icon}
                title={`No hay ${itemsName} en «${statusLabels.many[status]}».`}
                description="Elegí otro estado para ver los demás."
              />
            ) : (
              <EmptyState
                isCompact
                icon={icon}
                title={`Todavía no hay ${itemsName}.`}
                description={emptyHint}
              />
            )}
          </Card>
        )}
        {results && results.items.length > 0 && children(results.items)}
      </div>
    </div>
  )
}
