import { keepPreviousData, useQuery, useQueryClient } from '@tanstack/react-query'
import type { RequestIdentity } from '../../../shared/booking/useBookingRequest'
import { useSingleMutation } from '../../../shared/hooks/useSingleMutation'
import { useCallback } from 'react'
import { useToast, type ToastOptions } from '../../../shared/ui'
import {
  cancelDoorToDoorBooking,
  cancelSlot,
  changeExclusiveTripStatus,
  changeParcelStatus,
  closeParcelIntake,
  createManualBooking,
  issueAccessCode,
  getAdminExclusiveTrips,
  getAgenda,
  getDoorToDoorBookings,
  quoteParcel,
  recordPayment,
  refundPayment,
  reopenParcelIntake,
  searchParcels,
} from '../api/adminApi'
import type { NewDoorToDoorBooking } from '../../bookings'
import { BOOKING_TAB_LABELS, PARCEL_STATUS_LABELS, TRIP_STATUS_LABELS } from '../statusLabels'
import type {
  AdminParcelStatus,
  AdminTripStatus,
  ManualPaymentMethod,
  ParcelSearch,
} from '../types'

export const adminKeys = {
  all: ['admin'] as const,
  offerings: ['admin', 'offerings'] as const,
  agenda: (date: string) => ['admin', 'agenda', date] as const,
  doorToDoor: (date: string) => ['admin', 'door-to-door', date] as const,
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

/** Every booking of the day, whatever its status: the page counts and filters them. */
export function useDoorToDoorBookings(date: string) {
  return useQuery({
    queryKey: adminKeys.doorToDoor(date),
    queryFn: ({ signal }) => getDoorToDoorBookings(date, signal),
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
  successToast?: (variables: TVariables, result: TResult) => ToastOptions,
) {
  const queryClient = useQueryClient()
  const toast = useToast()
  return useSingleMutation({
    mutationFn,
    onSuccess: (result, variables) => {
      if (successToast) toast.show(successToast(variables, result))
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey: adminKeys.all }),
  })
}

/** For the booking form, which already handles the sending. Failed or not, the panel may be out of date. */
export function useCreateManualBooking() {
  const queryClient = useQueryClient()
  return useCallback(
    (booking: NewDoorToDoorBooking, identity?: RequestIdentity) =>
      createManualBooking(booking, identity).finally(() => {
        void queryClient.invalidateQueries({ queryKey: adminKeys.all })
      }),
    [queryClient],
  )
}

/** Collected in cash or by transfer: the booking (or exclusive trip) is confirmed. */
export function useRecordPayment(bookingId: number) {
  return useAdminMutation(
    (method: ManualPaymentMethod) => recordPayment(bookingId, method),
    () => ({ title: 'Cobro registrado', description: 'La reserva quedó confirmada.' }),
  )
}

export function useRefundPayment(bookingId: number) {
  return useAdminMutation(
    () => refundPayment(bookingId),
    (_variables: void, { paymentStatus }) =>
      paymentStatus === 'REFUNDED'
        ? { title: 'Dinero devuelto', description: 'Mercado Pago ya devolvió el total al cliente.' }
        : {
            title: 'Devolución pedida',
            description: 'Mercado Pago la está procesando. Cuando termine, lo vas a ver acá.',
          },
  )
}

/** Changes nothing the panel shows. The code is only in this result: it is gone when its dialog closes. */
export function useIssueAccessCode(bookingId: number) {
  return useSingleMutation({
    mutationFn: (revokePrevious: boolean) => issueAccessCode(bookingId, revokePrevious),
    gcTime: 0,
  })
}

/** Which tab has it now. */
function movedTo(tab: string): string {
  return `Está en «${tab}».`
}

export function useCancelDoorToDoorBooking(bookingId: number) {
  return useAdminMutation(
    () => cancelDoorToDoorBooking(bookingId),
    () => ({
      title: 'Reserva cancelada',
      description: movedTo(BOOKING_TAB_LABELS.CANCELLED),
    }),
  )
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
  CANCELLED: 'Envío cancelado',
}

export function useQuoteParcel(parcelId: number) {
  return useAdminMutation(
    (price: number) => quoteParcel(parcelId, price),
    () => ({
      title: 'Cotización guardada',
      description: movedTo(PARCEL_STATUS_LABELS.many.QUOTED),
    }),
  )
}

export function useChangeParcelStatus(parcelId: number) {
  return useAdminMutation(
    (status: AdminParcelStatus) => changeParcelStatus(parcelId, status),
    (status) => ({
      title: PARCEL_TOASTS[status],
      description: movedTo(PARCEL_STATUS_LABELS.many[status]),
    }),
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
    (status) => ({
      title: TRIP_TOASTS[status],
      description: movedTo(TRIP_STATUS_LABELS.many[status]),
    }),
  )
}
