import { useQuery } from '@tanstack/react-query'
import { useCreateBooking } from '../../../shared/booking/useCreateBooking'
import { createParcel, getParcelSlots } from '../api/parcelsApi'

export const parcelKeys = {
  all: ['parcels'] as const,
  slots: (from: string, to: string) => ['parcels', 'slots', from, to] as const,
  calendar: ['parcels', 'calendar'] as const,
}

export function useParcelSlots(from: string, to: string) {
  return useQuery({
    queryKey: parcelKeys.slots(from, to),
    queryFn: ({ signal }) => getParcelSlots({ from, to }, signal),
  })
}

export function useCreateParcel() {
  return useCreateBooking(createParcel, parcelKeys.all)
}
