import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { createParcel, getParcelSlots } from '../api/parcelsApi'
import type { NewParcel } from '../types'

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

/** Refreshes the departures either way: the company may have closed one meanwhile. */
export function useCreateParcel() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (parcel: NewParcel) => createParcel(parcel),
    onSettled: () => queryClient.invalidateQueries({ queryKey: parcelKeys.all }),
  })
}
