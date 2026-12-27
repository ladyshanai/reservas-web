import { useQuery, useQueryClient } from '@tanstack/react-query'
import type { CustomerDecision } from '../../../shared/booking/bookingStatus'
import { useSingleMutation } from '../../../shared/hooks/useSingleMutation'
import { catalogKeys } from '../../catalog'
import { exclusiveTripKeys } from '../../exclusiveTrips'
import {
  changeBookingStatus,
  createAccessCode,
  findBooking,
  forgetBooking,
  getMyBookings,
  redeemAccessCode,
  uploadParcelPhoto,
} from '../api/myBookingApi'
import type { FoundBooking } from '../types'

/** Kept only in memory (query cache), never in storage. */
const myBookingKeys = {
  all: ['my-booking'] as const,
  list: ['my-booking', 'list'] as const,
  detail: (code: string) => ['my-booking', 'detail', code] as const,
}

export function useMyBookings() {
  return useQuery({
    queryKey: myBookingKeys.list,
    queryFn: ({ signal }) => getMyBookings(signal),
    // The customer may have just booked in this very tab.
    refetchOnMount: 'always',
  })
}

/**
 * Each unknown code counts against the IP limit in the backend, so it is never retried.
 * A found booking is refreshed now and then: the company may quote it meanwhile.
 */
export function useBooking(code: string | null) {
  return useQuery({
    queryKey: myBookingKeys.detail(code ?? ''),
    queryFn: ({ signal }) => findBooking(code!, signal),
    enabled: code !== null,
    retry: false,
  })
}

/** Asks for the booking again, whatever is in memory; the page behind shows the answer too. */
export function useLoadBooking(code: string) {
  const queryClient = useQueryClient()
  return () =>
    queryClient.fetchQuery({
      queryKey: myBookingKeys.detail(code),
      queryFn: ({ signal }) => findBooking(code, signal),
      staleTime: 0,
    })
}

export function useChangeBookingStatus(code: string) {
  const queryClient = useQueryClient()
  return useSingleMutation({
    mutationFn: (status: CustomerDecision) => changeBookingStatus(code, status),
    onSuccess: (booking) =>
      queryClient.setQueryData<FoundBooking>(myBookingKeys.detail(code), {
        access: 'FULL',
        booking,
      }),
    // A cancellation frees seats; accepting or cancelling an exclusive trip changes the free days.
    onSettled: () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: catalogKeys.all }),
        queryClient.invalidateQueries({ queryKey: exclusiveTripKeys.all }),
      ]),
  })
}

/** Uploads the photos one by one; stops at the first error so the customer sees which one failed. */
export function useUploadParcelPhotos(code: string) {
  const queryClient = useQueryClient()
  return useSingleMutation({
    mutationFn: async (photos: readonly File[]) => {
      for (const photo of photos) {
        await uploadParcelPhoto(code, photo)
      }
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey: myBookingKeys.detail(code) }),
  })
}

/** The code is only in this result: it is gone when the dialog that shows it closes. */
export function useCreateAccessCode(code: string) {
  return useSingleMutation({ mutationFn: () => createAccessCode(code), gcTime: 0 })
}

export function useRedeemAccessCode(code: string) {
  const queryClient = useQueryClient()
  return useSingleMutation({
    mutationFn: (accessCode: string) => redeemAccessCode(code, accessCode),
    // The same page now shows the whole booking.
    onSuccess: () => queryClient.invalidateQueries({ queryKey: myBookingKeys.all }),
  })
}

export function useForgetBooking(code: string) {
  const queryClient = useQueryClient()
  return useSingleMutation({
    mutationFn: () => forgetBooking(code),
    // What it showed must not stay in memory either.
    onSuccess: () => {
      queryClient.removeQueries({ queryKey: myBookingKeys.detail(code) })
      return queryClient.invalidateQueries({ queryKey: myBookingKeys.list })
    },
  })
}
