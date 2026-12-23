import type { BookingStatus } from '../../../shared/booking/bookingStatus'
import { FilterTabs } from '../../../shared/ui'
import { totalCount, type StatusCounts } from '../bookingResults'

export interface StatusTabsProps {
  readonly statuses: readonly BookingStatus[]
  readonly labels: Readonly<Record<BookingStatus, string>>
  /** How many items each status has; undefined while loading. */
  readonly counts: StatusCounts | undefined
  /** null is "Todos". */
  readonly value: BookingStatus | null
  readonly onChange: (status: BookingStatus | null) => void
}

const ALL = 'ALL'

/** One tab per status with how many items it has, and "Todos" at the end. */
export function StatusTabs({ statuses, labels, counts, value, onChange }: StatusTabsProps) {
  return (
    <FilterTabs<BookingStatus | typeof ALL>
      label="Estado"
      tabs={[
        ...statuses.map((status) => ({
          value: status,
          label: labels[status],
          count: counts && (counts[status] ?? 0),
        })),
        { value: ALL, label: 'Todos', count: counts && totalCount(counts) },
      ]}
      value={value ?? ALL}
      onChange={(tab) => onChange(tab === ALL ? null : tab)}
    />
  )
}
