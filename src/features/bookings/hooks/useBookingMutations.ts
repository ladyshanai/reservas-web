import { useMutation, useQueryClient } from '@tanstack/react-query'
import { cancelBooking, createDoorToDoorBooking } from '../api/bookingsApi'
import type { NewDoorToDoorBooking } from '../types'
import { catalogKeys } from '../../catalog'
import { bookingKeys } from './queryKeys'

/** Seats change on both success and failure (someone else may have taken them): always refresh. */
export function useCreateDoorToDoorBooking() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (booking: NewDoorToDoorBooking) => createDoorToDoorBooking(booking),
    onSettled: () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: catalogKeys.all }),
        queryClient.invalidateQueries({ queryKey: bookingKeys.myBookings }),
      ]),
  })
}

export function useCancelBooking() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (bookingId: number) => cancelBooking(bookingId),
    onSettled: () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: bookingKeys.myBookings }),
        queryClient.invalidateQueries({ queryKey: catalogKeys.all }),
      ]),
  })
}
