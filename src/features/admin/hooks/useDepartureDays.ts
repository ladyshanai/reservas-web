import { useQueries } from '@tanstack/react-query'
import { monthRange, type CalendarDay } from '../../../shared/booking/calendar'
import { getOfferingCalendar, OFFERING_CODES } from '../../catalog'
import { adminKeys } from './useAdmin'
import { useBookableOfferings } from './useAdminOfferings'

/**
 * Days of the month with departures still to leave, from the calendar customers see (it has no
 * past days, nor anything of a service that is closing). With several door to door services, a day is FULL only if all of them are.
 */
export function useDepartureDays(monthStart: string, today: string) {
  const range = monthRange(monthStart)
  const from = range.from < today ? today : range.from
  const offerings = useBookableOfferings(OFFERING_CODES.DOOR_TO_DOOR)
  const calendars = useQueries({
    // A month that already ended has nothing to mark.
    queries: (range.to < today ? [] : (offerings.data ?? [])).map(({ id }) => ({
      queryKey: adminKeys.departureDays(id, from, range.to),
      queryFn: ({ signal }: { signal: AbortSignal }) =>
        getOfferingCalendar(id, { from, to: range.to }, signal),
    })),
  })

  const statusByDay = new Map<string, CalendarDay['status']>()
  for (const { date, status } of calendars.flatMap(({ data }) => data ?? [])) {
    if (statusByDay.get(date) !== 'AVAILABLE') statusByDay.set(date, status)
  }
  return {
    statusOf: (isoDate: string) => statusByDay.get(isoDate),
    isError: offerings.isError || calendars.some(({ isError }) => isError),
  }
}
