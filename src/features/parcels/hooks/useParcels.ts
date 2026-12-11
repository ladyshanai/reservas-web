import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  createParcel,
  decideParcel,
  getMyParcels,
  getParcelSlots,
  uploadParcelPhoto,
} from '../api/parcelsApi'
import type { CustomerDecision } from '../../../shared/booking/bookingStatus'
import type { NewParcel } from '../types'

export const parcelKeys = {
  all: ['parcels'] as const,
  mine: ['parcels', 'mine'] as const,
  slots: (from: string, to: string) => ['parcels', 'slots', from, to] as const,
}

/** Parcels are bookings too: the generic bookings list must refresh with them. */
const MY_BOOKINGS_KEY = ['bookings'] as const

export function useParcelSlots(from: string, to: string) {
  return useQuery({
    queryKey: parcelKeys.slots(from, to),
    queryFn: ({ signal }) => getParcelSlots({ from, to }, signal),
  })
}

export function useMyParcels() {
  return useQuery({
    queryKey: parcelKeys.mine,
    queryFn: ({ signal }) => getMyParcels(signal),
  })
}

/** Refreshes the own parcels and the departures that take them (the company may have closed one). */
function useInvalidateParcels() {
  const queryClient = useQueryClient()
  return () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: parcelKeys.all }),
      queryClient.invalidateQueries({ queryKey: MY_BOOKINGS_KEY }),
    ])
}

export function useCreateParcel() {
  const invalidate = useInvalidateParcels()
  return useMutation({
    mutationFn: (parcel: NewParcel) => createParcel(parcel),
    onSettled: invalidate,
  })
}

export function useDecideParcel(parcelId: number) {
  const invalidate = useInvalidateParcels()
  return useMutation({
    mutationFn: (status: CustomerDecision) => decideParcel(parcelId, status),
    onSettled: invalidate,
  })
}

/** Uploads the photos one by one; stops at the first error so the customer sees which one failed. */
export function useUploadParcelPhotos(parcelId: number) {
  const invalidate = useInvalidateParcels()
  return useMutation({
    mutationFn: async (photos: readonly File[]) => {
      for (const photo of photos) {
        await uploadParcelPhoto(parcelId, photo)
      }
    },
    onSettled: invalidate,
  })
}
