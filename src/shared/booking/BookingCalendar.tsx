import { useQuery } from '@tanstack/react-query'
import { useMemo, useState } from 'react'
import { useToday } from '../hooks/useToday'
import { startOfMonth } from '../format/dates'
import { Alert, MonthCalendar, Spinner } from '../ui'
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
  /** Last bookable day, counted from today; the furthest possible when it is not known. */
  readonly daysAhead?: number
  readonly selectedDate: string | null
  /** Only called for available (green) days. */
  readonly onSelect: (isoDate: string) => void
}

/** Month calendar of a booking page: green days can be booked, red ones are full, grey ones have no service. */
export function BookingCalendar({
  queryKey,
  fetchDays,
  daysAhead,
  selectedDate,
  onSelect,
}: BookingCalendarProps) {
  const today = useToday()
  const months = useMemo(() => bookingMonths(today, daysAhead), [today, daysAhead])
  const [month, setMonth] = useState(() => startOfMonth(today))
  const range = monthRange(month)
  const days = useQuery({
    queryKey: [...queryKey, range.from, range.to],
    queryFn: ({ signal }) => fetchDays(range, signal),
  })
  const dayStatus = useMemo(() => dayStatusFrom(days.data, today), [days.data, today])

  return (
    <div className="flex flex-col gap-3">
      <MonthCalendar
        value={selectedDate}
        onChange={onSelect}
        today={today}
        dayStatus={dayStatus}
        minMonth={months.first}
        maxMonth={months.last}
        onMonthChange={setMonth}
      />
      {days.isPending && <Spinner label="Cargando días…" />}
      {days.isError && <Alert tone="error">{days.error.message}</Alert>}
      {days.data?.length === 0 && (
        <Alert tone="info">
          No hay días con servicio en este mes.{month < months.last && ' Probá con el siguiente.'}
        </Alert>
      )}
    </div>
  )
}
