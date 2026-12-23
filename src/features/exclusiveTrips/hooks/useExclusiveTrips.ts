import { useQuery } from '@tanstack/react-query'
import { useCreateBooking } from '../../../shared/booking/useCreateBooking'
import { createExclusiveTrip, getAvailableDays } from '../api/exclusiveTripsApi'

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

export function useCreateExclusiveTrip() {
  return useCreateBooking(createExclusiveTrip, exclusiveTripKeys.all)
}
