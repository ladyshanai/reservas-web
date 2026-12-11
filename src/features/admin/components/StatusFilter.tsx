import { useId } from 'react'
import { BOOKING_STATUS_LABELS, type BookingStatus } from '../../../shared/booking/bookingStatus'

export interface StatusFilterProps {
  readonly statuses: readonly BookingStatus[]
  readonly value: BookingStatus | null
  readonly onChange: (status: BookingStatus | null) => void
}

const ALL = 'ALL'

export function StatusFilter({ statuses, value, onChange }: StatusFilterProps) {
  const id = useId()
  return (
    <div className="flex items-center gap-2">
      <label htmlFor={id} className="text-sm font-medium">
        Estado
      </label>
      <select
        id={id}
        value={value ?? ALL}
        onChange={(event) =>
          onChange(event.target.value === ALL ? null : (event.target.value as BookingStatus))
        }
        className="min-h-11 rounded-lg border border-slate-300 bg-white px-3"
      >
        {statuses.map((status) => (
          <option key={status} value={status}>
            {BOOKING_STATUS_LABELS[status]}
          </option>
        ))}
        <option value={ALL}>Todos</option>
      </select>
    </div>
  )
}
