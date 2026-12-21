import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { createExclusiveTrip, getAvailableDays } from '../api/exclusiveTripsApi'
import type { NewExclusiveTrip } from '../types'

export const exclusiveTripKeys = {
  all: ['exclusive-trips'] as const,
  availableDays: ['exclusive-trips', 'available-days'] as const,
  calendar: ['exclusive-trips', 'calendar'] as const,
}

export function useAvailableDays() {
  return useQuery({
    queryKey: exclusiveTripKeys.availableDays,
    queryFn: ({ signal }) => getAvailableDays(signal),
  })
}

/** The available days may change either way (another trip may have taken the day). */
export function useCreateExclusiveTrip() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (trip: NewExclusiveTrip) => createExclusiveTrip(trip),
    onSettled: () => queryClient.invalidateQueries({ queryKey: exclusiveTripKeys.all }),
  })
}
