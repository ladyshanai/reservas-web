import { useQuery } from '@tanstack/react-query'
import { useCreateBooking } from '../../../shared/booking/useCreateBooking'
import { createExclusiveTrip, getAvailableDays, getTripRoutes } from '../api/exclusiveTripsApi'

export const exclusiveTripKeys = {
  all: ['exclusive-trips'] as const,
  availableDays: ['exclusive-trips', 'available-days'] as const,
  calendar: ['exclusive-trips', 'calendar'] as const,
  routes: ['exclusive-trips', 'routes'] as const,
}

export function useAvailableDays() {
  return useQuery({
    queryKey: exclusiveTripKeys.availableDays,
    queryFn: ({ signal }) => getAvailableDays(signal),
  })
}

export function useTripRoutes() {
  return useQuery({
    queryKey: exclusiveTripKeys.routes,
    queryFn: ({ signal }) => getTripRoutes(signal),
  })
}

export function useCreateExclusiveTrip() {
  return useCreateBooking(createExclusiveTrip, exclusiveTripKeys.all)
}
