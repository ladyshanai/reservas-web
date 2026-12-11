import { useQuery } from '@tanstack/react-query'
import { getMyBookings } from '../api/bookingsApi'
import { bookingKeys } from './queryKeys'

export function useMyBookings() {
  return useQuery({
    queryKey: bookingKeys.myBookings,
    queryFn: ({ signal }) => getMyBookings(signal),
  })
}
