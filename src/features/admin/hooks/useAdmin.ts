import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import type { BookingStatus } from '../../../shared/booking/bookingStatus'
import {
  cancelSlot,
  changeExclusiveTripStatus,
  changeParcelStatus,
  closeParcelIntake,
  getAdminExclusiveTrips,
  getAdminParcels,
  getAgenda,
  getDoorToDoorBookings,
  quoteParcel,
  reopenParcelIntake,
} from '../api/adminApi'
import type { AdminParcelStatus, AdminTripStatus } from '../types'

export const adminKeys = {
  all: ['admin'] as const,
  agenda: (date: string) => ['admin', 'agenda', date] as const,
  doorToDoor: (date: string, status: BookingStatus | null) =>
    ['admin', 'door-to-door', date, status] as const,
  parcels: (status: BookingStatus | null) => ['admin', 'parcels', status] as const,
  exclusiveTrips: (status: BookingStatus | null) => ['admin', 'exclusive-trips', status] as const,
}

/** Departures of the day; only fetched while they are shown (enabled). */
export function useAgenda(date: string, enabled = true) {
  return useQuery({
    queryKey: adminKeys.agenda(date),
    queryFn: ({ signal }) => getAgenda(date, signal),
    enabled,
  })
}

export function useDoorToDoorBookings(date: string, status: BookingStatus | null) {
  return useQuery({
    queryKey: adminKeys.doorToDoor(date, status),
    queryFn: ({ signal }) => getDoorToDoorBookings(date, status, signal),
  })
}

export function useAdminParcels(status: BookingStatus | null) {
  return useQuery({
    queryKey: adminKeys.parcels(status),
    queryFn: ({ signal }) => getAdminParcels(status, signal),
  })
}

export function useAdminExclusiveTrips(status: BookingStatus | null) {
  return useQuery({
    queryKey: adminKeys.exclusiveTrips(status),
    queryFn: ({ signal }) => getAdminExclusiveTrips(status, signal),
  })
}

/** Door to door, departures, parcels and trips show the same bookings: any admin change refreshes them all. */
function useAdminMutation<TVariables, TResult>(
  mutationFn: (variables: TVariables) => Promise<TResult>,
) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn,
    onSettled: () => queryClient.invalidateQueries({ queryKey: adminKeys.all }),
  })
}

export function useParcelIntake(slotId: number) {
  return useAdminMutation((closed: boolean) =>
    closed ? closeParcelIntake(slotId) : reopenParcelIntake(slotId),
  )
}

export function useCancelSlot(slotId: number) {
  return useAdminMutation(() => cancelSlot(slotId))
}

export function useQuoteParcel(parcelId: number) {
  return useAdminMutation((price: number) => quoteParcel(parcelId, price))
}

export function useChangeParcelStatus(parcelId: number) {
  return useAdminMutation((status: AdminParcelStatus) => changeParcelStatus(parcelId, status))
}

export function useChangeExclusiveTripStatus(tripId: number) {
  return useAdminMutation((status: AdminTripStatus) => changeExclusiveTripStatus(tripId, status))
}
