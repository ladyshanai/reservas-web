import { useQuery } from '@tanstack/react-query'
import { monthRange } from '../../../shared/booking/calendar'
import { getBookedDays } from '../api/adminApi'
import { adminKeys } from './useAdmin'

/** How many door-to-door bookings each day of the month has, past days included. */
export function useBookedDays(monthStart: string) {
  const range = monthRange(monthStart)
  const days = useQuery({
    queryKey: adminKeys.bookedDays(range.from, range.to),
    queryFn: ({ signal }) => getBookedDays(range, signal),
  })
  return {
    countOf: (isoDate: string) => days.data?.find(({ date }) => date === isoDate)?.bookings ?? 0,
    isError: days.isError,
  }
}
