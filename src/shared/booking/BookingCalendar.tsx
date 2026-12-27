import { useMemo } from 'react'
import { Alert, MonthCalendar, Spinner } from '../ui'
import { bookingMonths, dayStatusFrom, nextAvailableDay } from './calendar'
import { useBookingDays, type BookingDaysSource } from './useBookingDays'

export interface BookingCalendarProps {
  readonly source: BookingDaysSource
  readonly selectedDate: string | null
  /** Only called for available days. */
  readonly onSelect: (isoDate: string) => void
}

/** Month calendar of a booking: which days have room, are full, are closed or have no service. */
export function BookingCalendar({ source, selectedDate, onSelect }: BookingCalendarProps) {
  const { today, days } = useBookingDays(source)
  const months = bookingMonths(today, source.daysAhead)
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
      />
      {days.isPending && <Spinner label="Cargando días…" />}
      {days.isError && <Alert tone="error">{days.error.message}</Alert>}
      {days.data && nextAvailableDay(days.data) === null && (
        <Alert tone="info">Por ahora no hay fechas con lugar.</Alert>
      )}
    </div>
  )
}
