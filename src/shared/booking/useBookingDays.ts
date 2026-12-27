import { useQuery } from '@tanstack/react-query'
import { useToday } from '../hooks/useToday'
import { bookingRange, type CalendarDay, type DateRange } from './calendar'

/** Where the days of a service come from. */
export interface BookingDaysSource {
  /** Query key prefix of the service; the range is appended. Invalidating the prefix refreshes it. */
  readonly queryKey: readonly unknown[]
  readonly fetchDays: (range: DateRange, signal: AbortSignal) => Promise<CalendarDay[]>
  /** Last bookable day, counted from today; the furthest possible when it is not known. */
  readonly daysAhead?: number
}

/** Every day the service can be booked, in one request: the months, and the next day with room, come from it. */
export function useBookingDays({ queryKey, fetchDays, daysAhead }: BookingDaysSource) {
  const today = useToday()
  const range = bookingRange(today, daysAhead)
  const days = useQuery({
    queryKey: [...queryKey, range.from, range.to],
    queryFn: ({ signal }) => fetchDays(range, signal),
  })
  return { today, days }
}
