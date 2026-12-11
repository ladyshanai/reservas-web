import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import type { CustomerDecision } from '../../../shared/booking/bookingStatus'
import {
  createExclusiveTrip,
  decideExclusiveTrip,
  getAvailableDays,
  getMyExclusiveTrips,
} from '../api/exclusiveTripsApi'
import type { NewExclusiveTrip } from '../types'

export const exclusiveTripKeys = {
  all: ['exclusive-trips'] as const,
  availableDays: ['exclusive-trips', 'available-days'] as const,
  mine: ['exclusive-trips', 'mine'] as const,
}

/** Exclusive trips are bookings too: the generic bookings list must refresh with them. */
const MY_BOOKINGS_KEY = ['bookings'] as const

export function useAvailableDays() {
  return useQuery({
    queryKey: exclusiveTripKeys.availableDays,
    queryFn: ({ signal }) => getAvailableDays(signal),
  })
}

export function useMyExclusiveTrips() {
  return useQuery({
    queryKey: exclusiveTripKeys.mine,
    queryFn: ({ signal }) => getMyExclusiveTrips(signal),
  })
}

/** A confirmed trip takes the whole day, so the available days change too. */
function useInvalidateExclusiveTrips() {
  const queryClient = useQueryClient()
  return () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: exclusiveTripKeys.all }),
      queryClient.invalidateQueries({ queryKey: MY_BOOKINGS_KEY }),
    ])
}

export function useCreateExclusiveTrip() {
  const invalidate = useInvalidateExclusiveTrips()
  return useMutation({
    mutationFn: (trip: NewExclusiveTrip) => createExclusiveTrip(trip),
    onSettled: invalidate,
  })
}

export function useDecideExclusiveTrip(tripId: number) {
  const invalidate = useInvalidateExclusiveTrips()
  return useMutation({
    mutationFn: (status: CustomerDecision) => decideExclusiveTrip(tripId, status),
    onSettled: invalidate,
  })
}
