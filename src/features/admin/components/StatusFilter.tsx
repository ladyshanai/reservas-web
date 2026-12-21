import { BOOKING_STATUS_LABELS, type BookingStatus } from '../../../shared/booking/bookingStatus'
import { SelectField } from '../../../shared/ui'

export interface StatusFilterProps {
  readonly statuses: readonly BookingStatus[]
  readonly value: BookingStatus | null
  readonly onChange: (status: BookingStatus | null) => void
}

const ALL = 'ALL'

export function StatusFilter({ statuses, value, onChange }: StatusFilterProps) {
  const options = [
    ...statuses.map((status) => ({ value: status, label: BOOKING_STATUS_LABELS[status] })),
    { value: ALL, label: 'Todos' },
  ]
  return (
    <div className="w-full sm:w-56">
      <SelectField
        label="Estado"
        options={options}
        value={value ?? ALL}
        onChange={(event) =>
          onChange(event.target.value === ALL ? null : (event.target.value as BookingStatus))
        }
      />
    </div>
  )
}
