import { useQuery } from '@tanstack/react-query'
import { useMemo, useState } from 'react'
import { useToday } from '../hooks/useToday'
import { startOfMonth } from '../format/dates'
import { Alert, MonthCalendar } from '../ui'
import {
  bookingMonths,
  dayStatusFrom,
  monthRange,
  type CalendarDay,
  type DateRange,
} from './calendar'

export interface BookingCalendarProps {
  /** Query key prefix of the service; the month range is appended. Invalidating the prefix refreshes it. */
  readonly queryKey: readonly unknown[]
  readonly fetchDays: (range: DateRange, signal: AbortSignal) => Promise<CalendarDay[]>
  readonly selectedDate: string | null
  /** Only called for available (green) days. */
  readonly onSelect: (isoDate: string) => void
}

/** Month calendar of a booking page: green days can be booked, red ones are full, grey ones have no service. */
export function BookingCalendar({
  queryKey,
  fetchDays,
  selectedDate,
  onSelect,
}: BookingCalendarProps) {
  const today = useToday()
  const months = useMemo(() => bookingMonths(today), [today])
  const [month, setMonth] = useState(() => startOfMonth(today))
  const range = monthRange(month)
  const days = useQuery({
    queryKey: [...queryKey, range.from, range.to],
    queryFn: ({ signal }) => fetchDays(range, signal),
  })
  const dayStatus = useMemo(() => dayStatusFrom(days.data, today), [days.data, today])

  return (
    <div className="flex flex-col gap-2">
      <MonthCalendar
        value={selectedDate}
        onChange={onSelect}
        today={today}
        dayStatus={dayStatus}
        minMonth={months.first}
        maxMonth={months.last}
        onMonthChange={setMonth}
      />
      {days.isPending && <p className="text-slate-600">Cargando días…</p>}
      {days.isError && <Alert tone="error">{days.error.message}</Alert>}
      {days.data?.length === 0 && (
        <p className="text-slate-600">
          No hay días con servicio en este mes. Probá con el siguiente.
        </p>
      )}
    </div>
  )
}
