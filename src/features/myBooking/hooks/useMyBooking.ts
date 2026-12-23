import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useSingleMutation } from '../../../shared/hooks/useSingleMutation'
import type { CustomerDecision } from '../../../shared/booking/bookingStatus'
import type { BookingAccess } from '../../../shared/booking/types'
import { catalogKeys } from '../../catalog'
import { exclusiveTripKeys } from '../../exclusiveTrips'
import { changeBookingStatus, lookUpBooking, uploadParcelPhoto } from '../api/myBookingApi'

/** Kept only in memory (query cache), never in storage. */
const myBookingKey = (access: BookingAccess) => ['my-booking', access.code, access.phone] as const

/**
 * Each failed lookup counts against the IP limit in the backend, so it is never retried.
 * A found booking is refreshed now and then: the company may quote it meanwhile.
 */
export function useMyBooking(access: BookingAccess | null) {
  return useQuery({
    queryKey: access ? myBookingKey(access) : ['my-booking', 'none'],
    queryFn: () => lookUpBooking(access as BookingAccess),
    enabled: access !== null,
    retry: false,
  })
}

export function useChangeBookingStatus(access: BookingAccess) {
  const queryClient = useQueryClient()
  return useSingleMutation({
    mutationFn: (status: CustomerDecision) => changeBookingStatus(access, status),
    onSuccess: (updated) => queryClient.setQueryData(myBookingKey(access), updated),
    // A cancellation frees seats; accepting or cancelling an exclusive trip changes the free days.
    onSettled: () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: catalogKeys.all }),
        queryClient.invalidateQueries({ queryKey: exclusiveTripKeys.all }),
      ]),
  })
}

/** Uploads the photos one by one; stops at the first error so the customer sees which one failed. */
export function useUploadParcelPhotos(access: BookingAccess) {
  const queryClient = useQueryClient()
  return useSingleMutation({
    mutationFn: async (photos: readonly File[]) => {
      for (const photo of photos) {
        await uploadParcelPhoto(access, photo)
      }
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey: myBookingKey(access) }),
  })
}
