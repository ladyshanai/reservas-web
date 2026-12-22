import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { BOOKING_STATUS_LABELS, type BookingStatus } from '../../../shared/booking/bookingStatus'
import { useToast, type ToastOptions } from '../../../shared/ui'
import {
  cancelSlot,
  changeExclusiveTripStatus,
  changeParcelStatus,
  closeParcelIntake,
  getAdminExclusiveTrips,
  getAgenda,
  getDoorToDoorBookings,
  quoteParcel,
  reopenParcelIntake,
  searchParcels,
} from '../api/adminApi'
import type { AdminParcelStatus, AdminTripStatus, ParcelSearch } from '../types'

export const adminKeys = {
  all: ['admin'] as const,
  agenda: (date: string) => ['admin', 'agenda', date] as const,
  doorToDoor: (date: string, status: BookingStatus | null) =>
    ['admin', 'door-to-door', date, status] as const,
  departureDays: (offeringId: number, from: string, to: string) =>
    ['admin', 'departure-days', offeringId, from, to] as const,
  bookedDays: (from: string, to: string) => ['admin', 'booked-days', from, to] as const,
  parcels: (search: ParcelSearch) => ['admin', 'parcels', search] as const,
  exclusiveTrips: ['admin', 'exclusive-trips'] as const,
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

/** Keeps the previous results in sight while the new ones arrive. */
export function useParcelSearch(search: ParcelSearch) {
  return useQuery({
    queryKey: adminKeys.parcels(search),
    queryFn: ({ signal }) => searchParcels(search, signal),
    placeholderData: keepPreviousData,
  })
}

export function useAdminExclusiveTrips() {
  return useQuery({
    queryKey: adminKeys.exclusiveTrips,
    queryFn: ({ signal }) => getAdminExclusiveTrips(signal),
  })
}

/** Door to door, departures, parcels and trips show the same bookings: any admin change refreshes them all. */
function useAdminMutation<TVariables, TResult>(
  mutationFn: (variables: TVariables) => Promise<TResult>,
  /** Toast after a success. It lives here because the item may leave the list (and unmount) at once. */
  successToast?: (variables: TVariables) => ToastOptions,
) {
  const queryClient = useQueryClient()
  const toast = useToast()
  return useMutation({
    mutationFn,
    onSuccess: (_result, variables) => {
      if (successToast) toast.show(successToast(variables))
    },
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

const PARCEL_TOASTS: Record<AdminParcelStatus, string> = {
  PICKED_UP: 'Paquete retirado',
  COMPLETED: 'Paquete entregado',
  REJECTED: 'Pedido rechazado',
}

/** Which tab has it now. */
function movedTo(status: BookingStatus): string {
  return `Está en «${BOOKING_STATUS_LABELS[status]}».`
}

export function useQuoteParcel(parcelId: number) {
  return useAdminMutation(
    (price: number) => quoteParcel(parcelId, price),
    () => ({ title: 'Cotización guardada', description: movedTo('QUOTED') }),
  )
}

export function useChangeParcelStatus(parcelId: number) {
  return useAdminMutation(
    (status: AdminParcelStatus) => changeParcelStatus(parcelId, status),
    (status) => ({ title: PARCEL_TOASTS[status], description: movedTo(status) }),
  )
}

const TRIP_TOASTS: Record<AdminTripStatus, string> = {
  COMPLETED: 'Viaje completado',
  CANCELLED: 'Viaje cancelado',
  REJECTED: 'Pedido rechazado',
}

export function useChangeExclusiveTripStatus(tripId: number) {
  return useAdminMutation(
    (status: AdminTripStatus) => changeExclusiveTripStatus(tripId, status),
    (status) => ({ title: TRIP_TOASTS[status], description: movedTo(status) }),
  )
}
